// A loopback-only stand-in for Supabase (sign-in plus database functions), backed by in-memory PGlite running the real
// migrations and the draft words. For trying the app on this machine without touching any real project.
// Never deploy this: the email code is fixed and tokens are not signed.
import { createServer, type IncomingMessage } from 'node:http'
import { PGlite } from '@electric-sql/pglite'
import { call, freshDb, newUser } from '../tests/harness.ts'

export const PORT = 54329
export const CODE = '123456' // the "emailed" 6-digit code
// Ready-made test sign-ins for this stand-in only (the child's picture code is apple, apple, apple).
const DEMO = { parent: 'demo-parent@lotlup.test', teacher: 'demo-teacher@lotlup.test', password: 'lotlup-local-test-1' }

type User = { id: string; email: string; password: string; confirmed: string | null }

export async function start(appOrigin: string) {
  const db: PGlite = await freshDb()
  const users = new Map<string, User>()
  const tokens = new Map<string, User>()
  let queue: Promise<unknown> = Promise.resolve() // PGlite has one connection: run one request at a time
  // The "emails" sent so far. Each link works once, like Supabase's. Read them at /dev/mail.
  const mail: { code: string; user: User; kind: 'signup' | 'recovery'; to: string; used: boolean; followed: boolean }[] = []
  const send = (user: User, kind: 'signup' | 'recovery', to: string | null) =>
    mail.unshift({ code: crypto.randomUUID(), user, kind, to: to?.startsWith(`${appOrigin}/`) ? to : appOrigin, used: false, followed: false })
  const confirm = async (u: User) => {
    u.confirmed ??= new Date().toISOString()
    await db.query('update auth.users set email_confirmed_at = now() where id = $1', [u.id])
  }

  for (const email of [DEMO.parent, DEMO.teacher]) {
    const id = await newUser(db)
    users.set(email, { id, email, password: DEMO.password, confirmed: new Date().toISOString() })
    if (email === DEMO.parent) {
      await call(db, id, 'setup_account', { p_kind: 'parent' })
      await call(db, id, 'create_learner_profile', { p_adj: 1, p_animal: 1, p_grade: 1, p_pin: [0, 0, 0] })
    } else {
      await call(db, id, 'setup_account', { p_kind: 'teacher' })
      await call(db, id, 'create_class', { p_grade: 3, p_name: 0 })
    }
  }

  const publicUser = (u: User) => ({
    id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: u.confirmed, is_anonymous: false,
    app_metadata: { provider: 'email' }, user_metadata: {}, identities: [{ id: u.id, provider: 'email' }], created_at: u.confirmed ?? new Date().toISOString(),
  })
  const session = (u: User) => {
    const exp = Math.floor(Date.now() / 1000) + 3600
    const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
    const access = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: u.id, role: 'authenticated', exp })}.${part({ r: crypto.randomUUID() })}`
    const refresh = crypto.randomUUID()
    tokens.set(access, u).set(refresh, u)
    return { access_token: access, refresh_token: refresh, token_type: 'bearer', expires_in: 3600, expires_at: exp, user: publicUser(u) }
  }
  const fail = (status: number, error_code: string, msg: string) => ({ status, body: { code: status, error_code, msg } })
  const alive = async (u?: User) => u && (await db.query('select 1 from auth.users where id = $1', [u.id])).rows.length ? u : undefined

  async function handle(req: IncomingMessage, body: Record<string, unknown>): Promise<{ status: number; body?: unknown; headers?: Record<string, string> }> {
    const url = new URL(req.url!, 'http://local')
    const bearer = req.headers.authorization?.replace(/^Bearer /i, '') ?? ''
    const me = await alive(tokens.get(bearer))
    const email = String(body.email ?? '').toLowerCase()
    const known = users.get(email)

    switch (`${req.method} ${url.pathname}`) {
      case 'POST /auth/v1/signup': {
        if (known) return { status: 200, body: { ...publicUser(known), identities: [] } }
        const user = { id: crypto.randomUUID(), email, password: String(body.password), confirmed: null }
        users.set(email, user)
        await db.query('insert into auth.users (id) values ($1)', [user.id])
        send(user, 'signup', url.searchParams.get('redirect_to'))
        return { status: 200, body: publicUser(user) }
      }
      case 'POST /auth/v1/verify': {
        if (!known || body.token !== CODE) return fail(403, 'otp_expired', 'Token has expired or is invalid')
        await confirm(known)
        return { status: 200, body: session(known) }
      }
      case 'POST /auth/v1/token': {
        if (url.searchParams.get('grant_type') === 'pkce') {
          const m = mail.find((x) => x.code === body.auth_code && x.followed && !x.used)
          if (!m || !body.code_verifier) return fail(400, 'flow_state_not_found', 'Invalid flow state')
          m.used = true
          return { status: 200, body: session(m.user) }
        }
        if (url.searchParams.get('grant_type') === 'refresh_token') {
          const user = await alive(tokens.get(String(body.refresh_token)))
          return user ? { status: 200, body: session(user) } : fail(400, 'refresh_token_not_found', 'Invalid Refresh Token')
        }
        const user = await alive(known)
        if (!user || user.password !== body.password) return fail(400, 'invalid_credentials', 'Invalid login credentials')
        return user.confirmed ? { status: 200, body: session(user) } : fail(400, 'email_not_confirmed', 'Email not confirmed')
      }
      case 'GET /auth/v1/user': return me ? { status: 200, body: publicUser(me) } : fail(403, 'user_not_found', 'User not found')
      case 'PUT /auth/v1/user':
        if (!me) return fail(403, 'user_not_found', 'User not found')
        if (body.password) me.password = String(body.password)
        return { status: 200, body: publicUser(me) }
      case 'POST /auth/v1/logout': tokens.delete(bearer); return { status: 204 }
      case 'POST /auth/v1/resend':
        if (known && !known.confirmed) send(known, 'signup', url.searchParams.get('redirect_to'))
        return { status: 200, body: {} }
      case 'POST /auth/v1/recover':
        if (known) send(known, 'recovery', url.searchParams.get('redirect_to'))
        return { status: 200, body: {} }
      case 'GET /dev/mail': {
        const text = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
        const rows = mail.map((m) => `<li><p>To ${text(m.user.email)}</p><p><a href="/dev/follow?code=${m.code}">${m.kind === 'signup' ? 'Confirm your signup' : 'Reset password'}</a></p></li>`)
        return { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, body: `<!doctype html><title>Local inbox</title><h1>Local inbox</h1><ul>${rows.join('') || '<li>No email yet.</li>'}</ul>` }
      }
      case 'GET /dev/follow': {
        const m = mail.find((x) => x.code === url.searchParams.get('code'))
        if (!m) return { status: 404, body: { message: 'not found' } }
        const to = new URL(m.to)
        if (m.followed) to.search = 'error=access_denied&error_code=otp_expired'
        else { m.followed = true; await confirm(m.user); to.searchParams.set('code', m.code) }
        return { status: 303, headers: { location: to.href } }
      }
    }

    const fn = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1]
    const names = Object.keys(body)
    if (req.method !== 'POST' || !fn || names.some((n) => !/^[a-z_]+$/.test(n))) return { status: 404, body: { message: 'not found' } }
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [me?.id ?? ''])
    await db.exec(`set role ${me ? 'authenticated' : 'anon'}`)
    try {
      const { rows } = await db.query<{ r: unknown }>(`select public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`, names.map((n) => body[n]))
      return { status: 200, body: rows[0].r === '' ? null : rows[0].r }
    } catch (e) {
      const { message, code } = e as Error & { code?: string }
      return { status: code === '42501' ? 403 : 400, body: { message, code } }
    } finally {
      await db.exec('reset role')
    }
  }

  const server = createServer((req, res) => {
    const headers = {
      'access-control-allow-origin': appOrigin, 'access-control-allow-methods': 'GET,POST,PUT,OPTIONS',
      'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*', 'content-type': 'application/json',
    }
    if (req.method === 'OPTIONS') return void res.writeHead(204, headers).end()
    let raw = ''
    req.on('data', (c) => { raw += c })
    req.on('end', () => {
      queue = queue.then(async () => {
        const out = await handle(req, raw ? JSON.parse(raw) : {})
        const html = out.headers?.['content-type']?.startsWith('text/html')
        res.writeHead(out.status, { ...headers, ...out.headers }).end(out.body === undefined ? undefined : html ? String(out.body) : JSON.stringify(out.body))
      }).catch((e) => { console.error(e); if (!res.headersSent) res.writeHead(500, headers).end(JSON.stringify({ message: 'local backend error' })) })
    })
  })
  await new Promise<void>((done) => server.listen(PORT, '127.0.0.1', done)) // this machine only
  return server
}
