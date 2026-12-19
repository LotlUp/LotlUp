'use client'
import { Loading } from '@/components/Loading'
import { useCallback, useEffect, useState } from 'react'
import { Celebrate } from '@/components/Celebrate'
import { EventCard } from '@/components/EventCard'
import { useLearner } from '@/components/Learner'
import { Alert, Button, Card, LoadError, ProgressBar, Screen, Coin } from '@/components/ui'
import { earned } from '@/lib/badges'
import { nextMidnight, timeLeft } from '@/lib/dates'
import type { Events, GameEvent } from '@/lib/learner'
import { play } from '@/lib/sounds'
import { rpc } from '@/lib/supabase'

const TEXT: Record<string, (n: number) => string> = {
  lesson: (n) => `Finish ${n} lesson`, correct: (n) => `Get ${n} answers right`, review: (n) => `Review ${n} words`,
}

export default function EventsPage() {
  const { id, home, refresh } = useLearner()
  const [data, setData] = useState<Events>()
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [won, setWon] = useState(0)
  const load = useCallback(() => rpc<Events>('get_events', { p_learner: id }).then((d) => { setData(d); setLoadError('') }, (e) => setLoadError(e.message)), [id])
  useEffect(() => {
    void load()
    return () => setError('') // Next keeps hidden pages alive: don't come back to an old warning
  }, [load])

  async function act(fn: string, args: Record<string, unknown>, prize = false) {
    setError('')
    setBusy(true)
    try {
      await rpc(fn, { p_learner: id, ...args })
      if (prize) { setWon((n) => n + 1); play('win') }
    } catch (e) { setError((e as Error).message) }
    await Promise.all([load(), refresh()])
    setBusy(false)
  }
  const claim = (e: GameEvent) => act('claim_event', { p_code: e.code, p_starts: e.starts }, true)

  return (
    <Screen className="space-y-6">
      {won > 0 && <Celebrate key={won} />}
      <h1 className="text-3xl font-extrabold">Events</h1>
      {error && <Alert title="That didn’t work">{error}</Alert>}

      <section aria-labelledby="quests" className="space-y-3">
        <h2 id="quests" className="text-xl font-extrabold">Today’s quests</h2>
        <p className="text-sm text-text-muted">New quests in {timeLeft(nextMidnight())}.</p>
        {home.quests.map((q) => (
          <Card key={q.code} className="space-y-2">
            <div className="flex justify-between gap-2 font-semibold"><span>{TEXT[q.code]?.(q.goal) ?? q.code}</span><span className="shrink-0"><Coin /> {q.coins}<span className="sr-only"> coins</span></span></div>
            <ProgressBar value={q.have} max={q.goal} label={TEXT[q.code]?.(q.goal) ?? q.code} />
            <p className="text-sm text-text-muted">{q.have} of {q.goal}</p>
            {q.claimed ? <p className="font-semibold">✓ Collected</p>
              : q.have >= q.goal && <Button variant="success" className="w-full" disabled={busy} onClick={() => act('claim_quest', { p_code: q.code }, true)}>Collect</Button>}
          </Card>
        ))}
      </section>

      <section aria-labelledby="events" className="space-y-3">
        <h2 id="events" className="text-xl font-extrabold">Join an event</h2>
        {loadError && <LoadError title="Couldn’t load events" message={loadError} onRetry={() => { setLoadError(''); void load(); void refresh() }} />}
        {!data ? !loadError && <Loading /> : data.events.map((e) => (
          <EventCard key={`${e.code}-${e.starts}`} event={e} today={data.today} busy={busy} onJoin={() => act('join_event', { p_code: e.code })} onClaim={() => claim(e)} />
        ))}
      </section>

      <section aria-labelledby="badges" className="space-y-3">
        <h2 id="badges" className="text-xl font-extrabold">My badges</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {data?.badges.map((b) => <Badge key={`${b.code}-${b.starts}`} emoji={b.emoji} title={b.title} note={new Date(`${b.starts}T12:00:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} done />)}
          {earned(home).map((b) => <Badge key={b.title} emoji={b.emoji} title={b.title} note={b.done ? b.how : `${b.how} · ${b.have} of ${b.goal}`} done={b.done} />)}
        </ul>
      </section>
    </Screen>
  )
}

function Badge({ emoji, title, note, done }: { emoji: string; title: string; note: string; done: boolean }) {
  return (
    <li className={`rounded-2xl p-3 text-center ${done ? 'bg-surface shadow-card' : 'border-2 border-dashed border-border'}`}>
      <span aria-hidden className={`mx-auto grid size-14 place-items-center rounded-full text-3xl ${done ? 'bg-sunny' : 'bg-surface-muted grayscale'}`}>{emoji}</span>
      <p className="mt-2 text-sm font-extrabold leading-tight">{title}</p>
      <p className="text-xs text-text-muted">{note}</p>
      <span className="sr-only">{done ? 'Earned' : 'Not earned yet'}</span>
    </li>
  )
}
