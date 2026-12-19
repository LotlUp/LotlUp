'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { AuthCard, Field, PasswordField } from '@/components/AuthCard'
import { Alert, Button } from '@/components/ui'
import { MIN_PASSWORD, authMessage, cooldownLeft, linkArrival, normalizeEmail } from '@/lib/auth'
import { resetLinkArrived, resetLinkUsed, supabase } from '@/lib/supabase'
import { useBusy } from '@/lib/useBusy'

/** Password reset: email → the link in it (or a 6-digit code) → new password. */
export default function Forgot() {
  // The address is read in the browser only, so the form renders once mounted.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false)
  return mounted ? <Reset /> : <AuthCard title="Reset your password"><p aria-live="polite" className="text-center">Loading…</p></AuthCard>
}

function Reset() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(0) // when the last code was sent
  const [code, setCode] = useState('')
  const [pw, setPw] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useBusy()
  const [error, setError] = useState('')
  const [wait, setWait] = useState(0)
  // Read once, on arrival: the Supabase client takes the code out of the address as soon as it has redeemed it.
  const [arrival, setArrival] = useState(() => linkArrival(location.search))
  const [linked, setLinked] = useState<boolean>() // whether the link that brought us here is a working reset link

  useEffect(() => {
    if (!wait) return
    const t = setTimeout(() => setWait(cooldownLeft(sent)), 1000)
    return () => clearTimeout(t)
  }, [wait, sent])

  useEffect(() => {
    if (arrival !== 'link') return
    let live = true
    resetLinkArrived().then((ok) => live && setLinked(ok))
    // Next keeps hidden pages alive: never leave a new-password box behind for the next person.
    return () => { live = false; setLinked(undefined); setPw(''); setTried(false) }
  }, [arrival])

  async function send(e?: React.FormEvent) {
    e?.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase().auth.resetPasswordForEmail(normalizeEmail(email), { redirectTo: `${location.origin}/forgot` })
    setBusy(false)
    if (error) return setError(authMessage(error))
    const now = Date.now()
    setSent(now)
    setWait(cooldownLeft(now))
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault()
    setTried(true)
    setError('')
    if (pw.length < MIN_PASSWORD) return
    setBusy(true)
    const { error } = await supabase().auth.verifyOtp({ email: normalizeEmail(email), token: code.trim(), type: 'recovery' })
    const result = error ? { error } : await supabase().auth.updateUser({ password: pw })
    if (result.error) { setError(authMessage(result.error)); setBusy(false); return }
    router.replace('/profiles')
  }

  async function setNew(e: React.FormEvent) {
    e.preventDefault()
    setTried(true)
    setError('')
    if (pw.length < MIN_PASSWORD) return
    setBusy(true)
    const { error } = await supabase().auth.updateUser({ password: pw })
    if (error) { setError(authMessage(error)); setBusy(false); return }
    resetLinkUsed()
    setArrival(null)
    router.replace('/profiles')
  }

  const back = <Link href="/login" className="underline">Back to log in</Link>
  const newPassword = <PasswordField label="New password" autoComplete="new-password" value={pw} onChange={setPw}
    error={tried && pw.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : undefined} hint={`At least ${MIN_PASSWORD} characters.`} />
  if (arrival === 'link' && linked === undefined) return <AuthCard title="Reset your password"><p role="status" className="text-center">Checking your link…</p></AuthCard>
  if (linked) return (
    <AuthCard title="Choose a new password" links={back}>
      <form onSubmit={setNew} className="space-y-3">
        {newPassword}
        {error && <Alert title="Couldn’t reset your password">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</Button>
      </form>
    </AuthCard>
  )
  if (!sent) return (
    <AuthCard title="Reset your password" links={back}>
      <p className="text-center">Enter your email and we’ll send you a reset link.</p>
      {arrival === 'expired' && <Alert title="That link didn’t work">It has expired or was already used. Send a new one.</Alert>}
      {linked === false && <Alert title="Open the link on the same device">Use the browser where you asked for it, or send a new one here.</Alert>}
      <form onSubmit={send} className="space-y-3">
        <Field label="Email" type="email" required autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {error && <Alert title="Couldn’t send the email">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Sending…' : 'Send email'}</Button>
      </form>
    </AuthCard>
  )
  return (
    <AuthCard title="Choose a new password" links={<>
      <button type="button" onClick={() => send()} disabled={wait > 0 || busy} className="font-semibold underline disabled:font-normal disabled:no-underline">
        {wait > 0 ? `Send again in ${wait}s` : 'Send the email again'}
      </button>
      <button type="button" onClick={() => { setSent(0); setCode(''); setError(''); setPw('') }} className="underline">Wrong email? Go back</button>
      {back}
    </>}>
      {/* Same words whether or not the email has an account. */}
      <p role="status" className="text-center">If <b className="break-all">{normalizeEmail(email)}</b> has an account, we sent it an email. Open the link in it.</p>
      <p className="text-center text-sm text-text-muted">If the email shows a 6-digit code, type it here instead.</p>
      <form onSubmit={reset} className="space-y-3">
        <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={10} required
          value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
        {newPassword}
        {error && <Alert title="Couldn’t reset your password">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy || code.length < 6}>{busy ? 'Saving…' : 'Save new password'}</Button>
      </form>
    </AuthCard>
  )
}
