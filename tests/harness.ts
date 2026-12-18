// PGlite harness: the real migrations plus every word (drafts included), with a minimal stand-in for Supabase Auth.
import { PGlite } from '@electric-sql/pglite'
import { readdirSync, readFileSync } from 'node:fs'
import { load, toSql } from '../scripts/build-seed.ts'

const file = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

export async function freshDb() {
  const db = new PGlite()
  await db.exec(file('tests/authStub.sql'))
  for (const name of readdirSync(new URL('../supabase/migrations', import.meta.url)).sort()) await db.exec(file(`supabase/migrations/${name}`))
  await db.exec(toSql(load().flatMap((f) => f.words)))
  return db
}

export async function newUser(db: PGlite) {
  const id = crypto.randomUUID()
  await db.query('insert into auth.users (id, email_confirmed_at) values ($1, now())', [id])
  return id
}

/** Calls a public function as a signed-in user (or as anon when uid is null). Args are passed by name. */
export async function call<T = any>(db: PGlite, uid: string | null, fn: string, args: Record<string, unknown> = {}): Promise<T> {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid ?? ''])
  await db.exec(`set role ${uid ? 'authenticated' : 'anon'}`)
  try {
    const names = Object.keys(args)
    const sql = `select public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`
    return (await db.query<{ r: T }>(sql, names.map((n) => args[n]))).rows[0].r
  } finally {
    await db.exec('reset role')
  }
}

export const one = async <T = any>(db: PGlite, sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0]
