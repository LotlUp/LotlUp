'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { Axolotl } from '@/components/Axolotl'
import { NewProfile } from '@/components/NewProfile'
import { PasswordGate } from '@/components/PasswordGate'
import { PinPad } from '@/components/PinPad'
import { Alert, Button, Card, LoadError, Screen, linkButton } from '@/components/ui'
import type { Account, Home, Learner } from '@/lib/learner'
import { className, gradeName, nickname } from '@/lib/names'
import { rpc, signOut } from '@/lib/supabase'

type Report = { today: string; days: { day: string; xp: number; lessons: number }[]; tricky: { word: string; definition: string }[] }

// The last seven days of practice, and the words this learner keeps missing.
function WeekReport({ id }: { id: string }) {
  const [report, setReport] = useState<Report>()
  useEffect(() => { rpc<Report>('learner_report', { p_learner: id }).then(setReport, () => setReport(undefined)) }, [id])
  if (!report) return null
  const last = Date.parse(`${report.today}T00:00:00Z`)
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(last - (6 - i) * 86_400_000)
    const found = report.days.find((d) => d.day === date.toISOString().slice(0, 10))
    return { label: date.toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' }), xp: found?.xp ?? 0, lessons: found?.lessons ?? 0 }
  })
  const top = Math.max(1, ...week.map((d) => d.xp))
  const practised = week.filter((d) => d.lessons > 0).length
  return (
    <section aria-label="This week" className="space-y-2 rounded-xl border-2 border-border p-3">
      <h3 className="font-bold">This week: practised {practised} of 7 days</h3>
      <ol className="flex items-end gap-2">
        {week.map((d, i) => (
          <li key={i} className="flex flex-1 flex-col items-center justify-end gap-1 text-xs">
            <span className="sr-only">{d.label}: {d.xp} XP, {d.lessons} {d.lessons === 1 ? 'lesson' : 'lessons'}</span>
            <span aria-hidden className={`w-full rounded-t ${d.xp ? 'bg-primary' : 'bg-border'}`} style={{ height: d.xp ? Math.max(8, Math.round((d.xp / top) * 52)) : 4 }} />
            <span aria-hidden className="text-text-muted">{d.label}</span>
          </li>
        ))}
      </ol>
      {report.tricky.length > 0 && (
        <div>
          <h4 className="font-semibold">Words that are still tricky</h4>
          <ul className="text-sm">
            {report.tricky.map((t) => <li key={t.word}><b>{t.word}</b>: {t.definition}</li>)}
          </ul>
        </div>
      )}
    </section>
  )
}

function Profile({ learner, isChild, reload }: { learner: Learner; isChild: boolean; reload: () => void }) {
  const [home, setHome] = useState<Home>()
  const [classes, setClasses] = useState<{ id: string; grade: number; name: number }[]>([])
  const [code, setCode] = useState('')
  const [pinOpen, setPinOpen] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const load = useCallback(() => Promise.all([
    rpc<Home>('get_home', { p_learner: learner.id }), rpc<{ id: string; grade: number; name: number }[]>('learner_classes', { p_learner: learner.id }),
  ]).then(([h, c]) => { setHome(h); setClasses(c); setLoadError('') }, (e) => setLoadError(e.message)), [learner.id])
  useEffect(() => { void load() }, [load])

  async function act(fn: string, args: Record<string, unknown>, done = '') {
    setError('')
    setNote('')
    try {
      const r = await rpc<{ ok?: boolean; reason?: string } | null>(fn, { p_learner: learner.id, ...args })
      if (r && r.ok === false) return setError(r.reason ?? 'That didn’t work.')
      setNote(done)
      await load()
    } catch (e) { setError((e as Error).message) }
  }
  const name = nickname(learner.adj, learner.animal)
  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-3">
        <Axolotl size={64} color={learner.color} outfit={learner.outfit} still label="" />
        <div><h2 className="text-lg font-bold">{name}</h2>
          {home && <p className="text-sm text-text-muted">{gradeName(home.level)} words · {home.mastered} mastered · {home.seen} met · {home.streak} day streak · {home.xp} XP</p>}</div>
      </div>
      {loadError && <LoadError title="Couldn’t load this profile" message={loadError} onRetry={() => { setLoadError(''); void load() }} />}
      <WeekReport id={learner.id} />
      <label className="flex items-center justify-between gap-3">
        <span className="font-semibold">School grade</span>
        <select value={home?.grade ?? learner.grade} onChange={(e) => { if (confirm('Changing the grade restarts the starting check. Continue?')) void act('update_learner', { p_grade: Number(e.target.value) }, 'Grade changed.') }}
          className="min-h-12 rounded-xl border-2 border-border bg-surface px-3 text-text">
          {Array.from({ length: 13 }, (_, g) => <option key={g} value={g}>{gradeName(g)}</option>)}
        </select>
      </label>
      <label className="flex min-h-12 items-center justify-between gap-3">
        <span><span className="font-semibold">Show on leaderboards</span><br /><span className="text-sm text-text-muted">Only the nickname and avatar are shown.</span></span>
        <input type="checkbox" defaultChecked={learner.on_leaderboard} className="size-7" onChange={(e) => void act('update_learner', { p_on_leaderboard: e.target.checked }, 'Saved.')} />
      </label>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void act('join_class', { p_code: code }, 'Joined the class.').then(() => setCode('')) }}>
        <label className="flex-1"><span className="sr-only">Class code for {name}</span>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} placeholder="Class code" autoComplete="off"
            className="min-h-12 w-full rounded-xl border-2 border-border bg-surface px-3 uppercase tracking-widest text-text" />
        </label>
        <Button type="submit" variant="secondary" disabled={code.length < 6}>Join</Button>
      </form>
      {classes.map((c) => (
        <p key={c.id} className="flex items-center justify-between gap-2">In {className(c.name, c.grade)}
          <button className="font-semibold underline" onClick={() => void act('leave_class', { p_class: c.id }, 'Left the class.')}>Leave</button></p>
      ))}
      {isChild && (pinOpen
        ? <PinPad label="Pick 3 new pictures" onDone={(pin) => { setPinOpen(false); void act('update_learner', { p_pin: pin }, 'New picture code saved.') }} />
        : <Button variant="secondary" className="w-full" onClick={() => setPinOpen(true)}>Change picture code</Button>)}
      {note && <p role="status" className="font-semibold">✓ {note}</p>}
      {error && <Alert title={error} />}
      <button className="font-semibold underline" onClick={async () => {
        if (!confirm(`Delete ${name} and all of its progress? This cannot be undone.`)) return
        try { await rpc('delete_learner', { p_learner: learner.id }); reload() } catch (e) { setError((e as Error).message) }
      }}>Delete this profile</button>
    </Card>
  )
}

function Grownups() {
  const router = useRouter()
  const [account, setAccount] = useState<Account>()
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(() => rpc<Account | null>('get_account').then((a) => (a ? setAccount(a) : router.replace('/profiles')), (e) => setError(e.message)), [router])
  useEffect(() => { void load() }, [load])

  async function download() {
    try {
      const data = await rpc('export_my_data')
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      a.download = 'lotlup-my-data.json'
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (e) { setError((e as Error).message) }
  }
  if (!account) return <Screen>{error ? <LoadError title="Couldn’t load" message={error} onRetry={() => { setError(''); void load() }} /> : <p role="status">Loading…</p>}</Screen>
  return (
    <Screen className="space-y-4">
      <h1 className="text-2xl font-bold">Grown-ups area</h1>
      <Link href={account.kind === 'teacher' ? '/teach' : '/profiles'} className={`${linkButton} border-2 border-border bg-surface`}>Back</Link>
      {account.learners.map((l) => <Profile key={l.id} learner={l} isChild={account.kind === 'parent'} reload={load} />)}
      {account.kind === 'parent' && account.learners.length < 6 && (adding
        ? <Card><NewProfile needsPin onDone={() => { setAdding(false); void load() }} /></Card>
        : <Button className="w-full" onClick={() => setAdding(true)}>Add a child</Button>)}
      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Your data</h2>
        <p>Download everything LotlUp stores for this account, or delete it all.</p>
        <Button variant="secondary" className="w-full" onClick={download}>Download my data</Button>
        <button className="w-full font-semibold underline" onClick={async () => {
          if (!confirm('Delete this account, every profile and all progress? This cannot be undone.')) return
          try { await rpc('delete_account'); await signOut() } catch (e) { setError((e as Error).message) }
        }}>Delete my account</button>
      </Card>
      {error && <Alert title={error} />}
      <Button variant="secondary" className="w-full" onClick={signOut}>Sign out</Button>
    </Screen>
  )
}

export default function GrownupsPage() {
  return <PasswordGate><Grownups /></PasswordGate>
}
