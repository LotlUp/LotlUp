'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Axolotl } from '@/components/Axolotl'
import { useLearner } from '@/components/Learner'
import { Card, Check, ProgressBar, Screen, linkButton } from '@/components/ui'
import type { Events } from '@/lib/learner'
import { BANDS, gradeName } from '@/lib/names'
import { rpc } from '@/lib/supabase'

export default function Learn() {
  const { id, home, look } = useLearner()
  const [events, setEvents] = useState<Events>()
  // The banner is a bonus: if it can't load, the lesson list still works.
  useEffect(() => { rpc<Events>('get_events', { p_learner: id }).then(setEvents, () => {}) }, [id, home.xp])
  const open = events?.events.filter((e) => !e.claimed) ?? []
  const ready = open.filter((e) => e.joined && e.have >= e.goal).length
  const band = home.level <= 1 ? 0 : home.level <= 3 ? 1 : home.level <= 5 ? 2 : home.level <= 8 ? 3 : 4
  return (
    <Screen className="space-y-4">
      <div className="flex items-center gap-4 rounded-3xl bg-lagoon p-4 text-ink shadow-card">
        <Axolotl size={120} color={look.color} outfit={look.outfit} pose={home.done_today ? 'celebrating' : 'idle'} />
        <div>
          <h1 className="text-3xl font-extrabold">{BANDS[band]}</h1>
          <p className="font-semibold">{gradeName(home.level)} words</p>
          <p className="mt-1 inline-block rounded-full bg-white px-3 py-1 text-sm font-extrabold text-ink">{home.done_today ? 'Great work today!' : home.streak ? 'Keep your streak going!' : 'Ready to learn?'}</p>
        </div>
      </div>
      {open.length > 0 && (
        <Link href="/quests" className="flex items-center gap-3 rounded-3xl bg-grape p-4 text-ink shadow-card">
          <span aria-hidden className="text-4xl">{open[0].emoji}</span>
          <span className="flex-1">
            <span className="block font-extrabold">{ready ? 'A prize is waiting!' : open.some((e) => e.joined) ? 'Your events' : 'Join an event'}</span>
            <span className="block text-sm font-semibold">{open.slice(0, 2).map((e) => e.title).join(' · ')}</span>
          </span>
          <span aria-hidden className="text-2xl font-bold">›</span>
        </Link>
      )}
      {!home.placed ? (
        <Card className="space-y-3">
          <p className="font-semibold">First, a quick check so your words are just right.</p>
          <Link href="/lesson?mode=placement" className={`${linkButton} bg-primary text-on-primary`}>Start the check</Link>
        </Card>
      ) : (
        <>
          <ol aria-label="Units">
            {home.units.map((u, i) => {
              const current = u.unit === home.unit, done = u.unit < home.unit
              return (
                <li key={u.unit} className="relative flex gap-3 pb-3">
                  {i < home.units.length - 1 && <span aria-hidden className={`absolute bottom-0 left-[1.6rem] top-14 w-1 rounded-full ${done ? 'bg-success' : 'bg-track'}`} />}
                  <span aria-hidden className={`grid size-14 shrink-0 place-items-center rounded-full text-lg font-extrabold ${
                    done ? 'bg-success text-on-success' : current ? 'bg-primary text-on-primary ring-4 ring-sunny' : 'bg-locked-bg text-locked'}`}>
                    {done ? <Check className="size-6" /> : u.unit}
                  </span>
                  {current ? (
                    <Card className="flex-1">
                      <div className="mb-2 flex items-baseline justify-between gap-2">
                        <h2 className="text-lg font-extrabold">Unit {u.unit}</h2>
                        <span className="text-sm text-text-muted">{u.mastered} of {u.words} mastered</span>
                      </div>
                      <ProgressBar value={u.mastered} max={u.words} label={`Unit ${u.unit} mastered words`} />
                      <Link href="/lesson" className={`${linkButton} mt-4 bg-primary text-on-primary`}>{u.seen ? 'Continue' : 'Start'}</Link>
                    </Card>
                  ) : (
                    <div className="flex min-h-14 flex-1 items-center justify-between gap-2">
                      <h2 className="font-extrabold">Unit {u.unit}</h2>
                      <span className="text-sm text-text-muted">{done ? '✓ Finished' : '🔒 Locked'}</span>
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
          {home.due > 0 && <Link href="/lesson?mode=review" className={`${linkButton} border-2 border-border bg-surface`}>Review {home.due} {home.due === 1 ? 'word' : 'words'}</Link>}
        </>
      )}
    </Screen>
  )
}
