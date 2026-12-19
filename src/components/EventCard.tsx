'use client'
import type { GameEvent } from '@/lib/learner'
import { Button, Card, ProgressBar, Coin } from './ui'

const UNIT: Record<GameEvent['metric'], string> = { days: 'days', lessons: 'lessons', correct: 'right answers', reviewed: 'words reviewed', xp: 'stars' }
const KIND: Record<GameEvent['cadence'], string> = { week: 'This week', weekend: 'Weekend', month: 'Team event', season: 'Season special' }
const TINT: Record<GameEvent['cadence'], string> = { week: 'bg-sky', weekend: 'bg-lagoon', month: 'bg-grape', season: 'bg-sunny' }
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

export function EventCard({ event: e, today, busy, onJoin, onClaim }: { event: GameEvent; today: string; busy: boolean; onJoin: () => void; onClaim: () => void }) {
  const left = days(today, e.ends)
  const when = left < 0 ? 'Finished — collect your prize' : left === 0 ? 'Last day' : `${left} ${left === 1 ? 'day' : 'days'} left`
  const have = Math.min(e.have, e.goal)
  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-3">
        <span aria-hidden className={`grid size-16 shrink-0 place-items-center rounded-2xl text-4xl ${TINT[e.cadence]}`}>{e.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-text-muted">{KIND[e.cadence]} · {when}</p>
          <h3 className="text-lg font-extrabold leading-tight">{e.title}</h3>
          <p className="text-sm text-text-muted">{e.blurb}</p>
        </div>
      </div>
      <p className="text-sm font-semibold">Prize: <Coin /> {e.coins} coins and the {e.title} badge</p>
      {e.joined && (
        <div className="space-y-1">
          <ProgressBar value={have} max={e.goal} label={`${e.title}: your progress`} />
          <p className="text-sm text-text-muted">{have} of {e.goal} {UNIT[e.metric]}</p>
        </div>
      )}
      {e.team_goal !== null && (
        <div className="space-y-1">
          <ProgressBar value={Math.min(e.team ?? 0, e.team_goal)} max={e.team_goal} label={`${e.title}: everyone together`} />
          <p className="text-sm text-text-muted">Everyone together: {(e.team ?? 0).toLocaleString('en-US')} of {e.team_goal.toLocaleString('en-US')} {UNIT[e.metric]}</p>
        </div>
      )}
      {!e.joined ? <Button className="w-full" disabled={busy} onClick={onJoin}>Join</Button>
        : e.claimed ? <p className="text-center font-bold">✓ Prize collected</p>
          : e.have >= e.goal ? <Button variant="success" className="w-full" disabled={busy} onClick={onClaim}>Collect prize</Button>
            : <p className="text-center text-sm font-bold">✓ You’re in</p>}
    </Card>
  )
}
