'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { AuthCard, Field } from '@/components/AuthCard'
import { Alert, Button } from '@/components/ui'
import { authMessage, cooldownLeft, linkArrival } from '@/lib/auth'
import { pendingEmail } from '@/lib/email'
import { supabase } from '@/lib/supabase'
import { useBusy } from '@/lib/useBusy'

const sentAt = () => { try { return Number(sessionStorage.getItem('code-sent-at') ?? 0) } catch { return 0 } }

/** "Check your email": the link in it lands back here; an emailed 6-digit code can be typed here instead. */
export default function Verify() {
  const router = useRouter()
  const [email, setEmail] = useState(pendingEmail)
  const [arrival, setArrival] = useState(() => (typeof window === 'undefined' ? null : linkArrival(location.search)))
  const [elsewhere, setElsewhere] = useState(false) // confirmed by the link, but opened in another browser
  const [code, setCode] = useState('')
  const [busy, setBusy] = useBusy()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  // The clock is read in the browser only (the screen renders after mounting; see below).
  const [wait, setWait] = useState(() => (typeof window === 'undefined' ? 0 : cooldownLeft(sentAt())))

  // Next keeps this page alive between visits: each time it shows, read the address again and start the form clean.
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- re-read on every show; this is the signal Next gives
    setEmail(pendingEmail())
    setArrival(linkArrival(location.search))
    setWait(cooldownLeft(sentAt()))
    return () => { setElsewhere(false); setCode(''); setError(''); setNotice('') }
  }, [])

  useEffect(() => {
    if (!wait) return
    const t = setTimeout(() => setWait(cooldownLeft(sentAt())), 1000)
    return () => clearTimeout(t)
  }, [wait])

  useEffect(() => {
    if (arrival !== 'link') return
    let live = true
    supabase().auth.getSession().then(({ data }) => {
      if (!live) return
      if (data.session) router.replace('/profiles')
      else setElsewhere(true)
    })
    return () => { live = false }
  }, [arrival, router])

  async function verify(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase().auth.verifyOtp({ email, token: code.trim(), type: 'signup' })
    if (error) { setError(authMessage(error)); setBusy(false); return }
    router.replace('/profiles')
  }

  async function resend() {
    setError('')
    const { error } = await supabase().auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${location.origin}/verify` } })
    if (error) return setError(authMessage(error))
    try { sessionStorage.setItem('code-sent-at', String(Date.now())) } catch {}
    setWait(cooldownLeft(Date.now()))
    setNotice('A new email is on its way. Check your spam folder too.')
  }

  // The email lives in this tab's storage, which the server can't read: render once mounted so both sides agree.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false)
  if (!mounted) return <AuthCard title="Check your email"><p aria-live="polite" className="text-center">Loading…</p></AuthCard>
  if (arrival === 'link') return elsewhere ? (
    <AuthCard title="Email confirmed" links={<Link href="/login" className="font-semibold underline">Log in</Link>}>
      <p className="text-center">Your account is ready. Log in to continue.</p>
    </AuthCard>
  ) : <AuthCard title="Confirming your email"><p role="status" className="text-center">One moment…</p></AuthCard>
  if (arrival === 'expired' && !email) return (
    <AuthCard title="That link didn’t work" links={<Link href="/login" className="font-semibold underline">Log in</Link>}>
      <p className="text-center">It has expired or was already used. Log in, and we’ll send a new one if you still need it.</p>
    </AuthCard>
  )
  if (!email) return (
    <AuthCard title="Verify your email" links={<Link href="/start" className="font-semibold underline">Create an account</Link>}>
      <p className="text-center">Start by creating your account, and we’ll email you a link.</p>
    </AuthCard>
  )
  return (
    <AuthCard title="Check your email" links={<>
      <button type="button" onClick={resend} disabled={wait > 0} className="font-semibold underline disabled:font-normal disabled:no-underline">
        {wait > 0 ? `Send again in ${wait}s` : 'Send the email again'}
      </button>
      <Link href="/signup" className="underline">Wrong email? Go back</Link>
      <Link href="/login" className="underline">Already verified? Sign in</Link>
    </>}>
      <p className="text-center">We sent an email to <b className="break-all">{email}</b>. Open the link in it to finish.</p>
      {arrival === 'expired' && <Alert title="That link didn’t work">It has expired or was already used. Send the email again.</Alert>}
      <p className="text-center text-sm text-text-muted">If the email shows a 6-digit code, type it here instead.</p>
      <form onSubmit={verify} className="space-y-3">
        <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={10} required
          value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="min-h-14 w-full rounded-xl border-2 border-border bg-surface px-4 text-center text-2xl tracking-[0.4em] placeholder:text-base placeholder:tracking-normal placeholder:text-text-muted" />
        {error && <Alert title="Couldn’t verify">{error}</Alert>}
        {notice && !error && <p role="status" className="text-center text-sm">{notice}</p>}
        <Button type="submit" className="w-full" disabled={busy || code.length < 6}>{busy ? 'Verifying…' : 'Verify'}</Button>
      </form>
    </AuthCard>
  )
}
