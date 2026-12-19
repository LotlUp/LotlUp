'use client'
// The first screen after signing in: finish setting up, then pick who is playing.
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { AccountChoice } from '@/components/AccountChoice'
import { AuthCard } from '@/components/AuthCard'
import { Axolotl } from '@/components/Axolotl'
import { NewProfile } from '@/components/NewProfile'
import { PinPad } from '@/components/PinPad'
import { Alert, Button } from '@/components/ui'
import { clearPending, pendingAccount, setActiveLearner, type Account, type Learner, type Pending } from '@/lib/learner'
import { nickname } from '@/lib/names'
import { requireUser, rpc, signOut } from '@/lib/supabase'

export default function Profiles() {
  const router = useRouter()
  const [account, setAccount] = useState<Account | null>()
  const [picked, setPicked] = useState<Learner>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  const play = useCallback((id: string) => { setActiveLearner(id); router.replace('/learn') }, [router])
  const open = useCallback((a: Account) => {
    if (a.kind === 'teacher') return router.replace('/teach')
    if (a.kind === 'self' && a.learners[0]) return play(a.learners[0].id)
    setAccount(a)
  }, [router, play])
  const setup = useCallback(async (p: Pending) => {
    setError('')
    try {
      const a = await rpc<Account>('setup_account', { p_kind: p.kind, p_birth_year: p.year ?? null, p_birth_month: p.month ?? null, p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone })
      clearPending()
      open(a)
    } catch (e) { clearPending(); setError((e as Error).message); setAccount(null) }
  }, [open])

  useEffect(() => {
    let live = true
    requireUser().then(() => rpc<Account | null>('get_account')).then((a) => {
      if (!live) return
      if (a) return open(a)
      const p = pendingAccount()
      if (p) return void setup(p)
      setAccount(null)
    }).catch((e) => live && setError(e.message))
    // Next keeps hidden pages alive: always come back to the list, never to someone's half-typed code.
    return () => { live = false; setPicked(undefined); setError('') }
  }, [open, setup, attempt])

  const out = <button onClick={signOut} className="underline">Sign out</button>
  if (account === undefined) return (
    <AuthCard title="One moment" links={out}>
      {error ? <><Alert title="Couldn’t load your account">{error}</Alert><Button onClick={() => { setError(''); setAttempt(attempt + 1) }}>Try again</Button></> : <p role="status" className="text-center">Loading…</p>}
    </AuthCard>
  )
  if (account === null) return (
    <AuthCard title="Finish setting up" links={out}>
      {error && <Alert title="Couldn’t set up the account">{error}</Alert>}
      <AccountChoice onChoose={setup} />
    </AuthCard>
  )
  if (account.learners.length === 0) return (
    <AuthCard title={account.kind === 'self' ? 'Make your profile' : 'Add your first child'} links={out}>
      <NewProfile needsPin={account.kind === 'parent'} onDone={(id) => (account.kind === 'self' ? play(id) : setAttempt(attempt + 1))} />
    </AuthCard>
  )
  if (picked) return (
    <AuthCard title={`Hi, ${nickname(picked.adj, picked.animal)}!`} links={<button onClick={() => { setPicked(undefined); setError('') }} className="underline">Not you? Go back</button>}>
      <PinPad label="Tap your secret pictures" onDone={async (pin) => {
        setError('')
        try {
          const r = await rpc<{ ok: boolean; wait_seconds?: number }>('check_pin', { p_learner: picked.id, p_pin: pin })
          if (r.ok) return play(picked.id)
          setError(r.wait_seconds ? `Too many tries. Wait ${Math.ceil(r.wait_seconds / 60)} minutes, or ask a grown-up to change the pictures.` : 'Not those ones. Try again.')
        } catch (e) { setError((e as Error).message) }
      }} />
      {error && <Alert title={error} />}
    </AuthCard>
  )
  return (
    <AuthCard title="Who’s learning?" links={<><Link href="/grownups" className="font-semibold underline">Grown-ups area</Link>{out}</>}>
      <ul className="flex flex-wrap justify-center gap-3">
        {account.learners.map((l) => (
          <li key={l.id} className="w-[calc(50%-0.375rem)]">
            <button onClick={() => (l.has_pin ? setPicked(l) : play(l.id))} className="raised grid min-h-12 w-full justify-items-center rounded-3xl border-2 border-surface-muted bg-surface px-3 py-3 font-extrabold">
              <Axolotl size={84} color={l.color} outfit={l.outfit} still label="" />
              <span>{nickname(l.adj, l.animal)}</span>
            </button>
          </li>
        ))}
      </ul>
    </AuthCard>
  )
}
