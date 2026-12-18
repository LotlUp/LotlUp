'use client'
import { useState } from 'react'
import { useLearner } from '@/components/Learner'
import { Alert, Button, Card, ProgressBar, Screen } from '@/components/ui'
import { nextMidnight, timeLeft } from '@/lib/dates'
import { rpc } from '@/lib/supabase'

const TEXT: Record<string, (n: number) => string> = {
  lesson: (n) => `Finish ${n} lesson`, correct: (n) => `Get ${n} answers right`, review: (n) => `Review ${n} words`,
}

export default function Quests() {
  const { id, home, refresh } = useLearner()
  const [error, setError] = useState('')
  async function claim(code: string) {
    setError('')
    try { await rpc('claim_quest', { p_learner: id, p_code: code }) } catch (e) { setError((e as Error).message) }
    await refresh()
  }
  return (
    <Screen className="space-y-3">
      <h1 className="text-2xl font-bold">Today’s quests</h1>
      <p className="text-text-muted">New quests in {timeLeft(nextMidnight())}.</p>
      {error && <Alert title="Couldn’t collect">{error}</Alert>}
      {home.quests.map((q) => (
        <Card key={q.code} className="space-y-2">
          <div className="flex justify-between gap-2 font-semibold"><span>{TEXT[q.code]?.(q.goal) ?? q.code}</span><span>🪙 {q.coins}</span></div>
          <ProgressBar value={q.have} max={q.goal} label={TEXT[q.code]?.(q.goal) ?? q.code} />
          <p className="text-sm text-text-muted">{q.have} of {q.goal}</p>
          {q.claimed ? <p className="font-semibold">✓ Collected</p> : q.have >= q.goal && <Button variant="success" className="w-full" onClick={() => claim(q.code)}>Collect</Button>}
        </Card>
      ))}
    </Screen>
  )
}
