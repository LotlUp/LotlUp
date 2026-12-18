'use client'
import Link from 'next/link'
import { Axolotl } from '@/components/Axolotl'
import { useLearner } from '@/components/Learner'
import { Card, ProgressBar, Screen, linkButton } from '@/components/ui'
import { BANDS, gradeName } from '@/lib/names'

export default function Learn() {
  const { home, look } = useLearner()
  const band = home.level <= 1 ? 0 : home.level <= 3 ? 1 : home.level <= 5 ? 2 : home.level <= 8 ? 3 : 4
  return (
    <Screen className="space-y-4">
      <div className="flex items-center gap-4">
        <Axolotl size={120} color={look.color} outfit={look.outfit} pose={home.done_today ? 'celebrating' : 'idle'} />
        <div>
          <h1 className="text-2xl font-bold">{BANDS[band]}</h1>
          <p className="text-text-muted">{gradeName(home.level)} words</p>
          <p className="font-semibold">{home.done_today ? 'Great work today!' : home.streak ? 'Keep your streak going!' : 'Ready to learn?'}</p>
        </div>
      </div>
      {!home.placed ? (
        <Card className="space-y-3">
          <p className="font-semibold">First, a quick check so your words are just right.</p>
          <Link href="/lesson?mode=placement" className={`${linkButton} bg-primary text-on-primary`}>Start the check</Link>
        </Card>
      ) : (
        <>
          <ol className="space-y-3" aria-label="Units">
            {home.units.map((u) => {
              const current = u.unit === home.unit, done = u.unit < home.unit
              return (
                <li key={u.unit}>
                  <Card className={current ? 'border-node-current-ring border-4' : ''}>
                    <div className="mb-2 flex items-baseline justify-between gap-2">
                      <h2 className="text-lg font-bold">Unit {u.unit}</h2>
                      <span className="text-sm text-text-muted">{done ? '✓ Finished' : current ? `${u.mastered} of ${u.words} mastered` : '🔒 Locked'}</span>
                    </div>
                    <ProgressBar value={done ? u.words : u.mastered} max={u.words} label={`Unit ${u.unit} mastered words`} />
                    {current && <Link href="/lesson" className={`${linkButton} mt-3 bg-primary text-on-primary`}>{u.seen ? 'Continue' : 'Start'}</Link>}
                  </Card>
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
