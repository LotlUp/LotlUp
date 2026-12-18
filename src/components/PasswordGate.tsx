'use client'
// Keeps children out of the grown-up area: asks for the account password again, for ten minutes at a time.
import Link from 'next/link'
import { useEffect, useState, type ReactNode } from 'react'
import { authMessage } from '@/lib/auth'
import { requireUser, supabase } from '@/lib/supabase'
import { AuthCard, PasswordField } from './AuthCard'
import { Alert, Button } from './ui'

const KEY = 'grownup-until'

export function PasswordGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ email: string; open: boolean }>()
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    requireUser().then((u) => {
      let until = 0
      try { until = Number(sessionStorage.getItem(KEY)) } catch {}
      setState({ email: u.email!, open: until > Date.now() })
    })
  }, [])
  if (!state) return <AuthCard title="Grown-ups"><p role="status" className="text-center">Loading…</p></AuthCard>
  if (state.open) return children
  async function unlock(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase().auth.signInWithPassword({ email: state!.email, password: pw })
    setBusy(false)
    if (error) return setError(authMessage(error))
    try { sessionStorage.setItem(KEY, String(Date.now() + 10 * 60_000)) } catch {}
    setState({ ...state!, open: true })
  }
  return (
    <AuthCard title="Grown-ups only" links={<Link href="/profiles" className="underline">Back</Link>}>
      <p className="text-center">Enter the account password to continue.</p>
      <form onSubmit={unlock} className="space-y-3">
        <PasswordField autoComplete="current-password" value={pw} onChange={setPw} />
        {error && <Alert title="Couldn’t unlock">{error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Checking…' : 'Continue'}</Button>
      </form>
    </AuthCard>
  )
}
