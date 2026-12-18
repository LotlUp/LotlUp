'use client'
import { useEffect, useState } from 'react'
import { useLearner } from '@/components/Learner'
import { Alert, Card, Screen } from '@/components/ui'
import { speak } from '@/lib/speak'
import { rpc } from '@/lib/supabase'

type Met = { word: string; emoji: string | null; definition: string; sentence: string; box: number; mastered: boolean }

export default function Words() {
  const { id } = useLearner()
  const [words, setWords] = useState<Met[]>()
  const [error, setError] = useState('')
  useEffect(() => { rpc<Met[]>('get_words', { p_learner: id }).then(setWords, (e) => setError(e.message)) }, [id])
  return (
    <Screen className="space-y-3">
      <h1 className="text-2xl font-bold">My words</h1>
      {error && <Alert title="Couldn’t load your words">{error}</Alert>}
      {!words && !error && <p role="status">Loading…</p>}
      {words?.length === 0 && <p>Words you meet in lessons show up here.</p>}
      <ul className="space-y-3">
        {words?.map((w) => (
          <li key={w.word}>
            <Card>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-word text-xl font-bold">{w.emoji} {w.word}</h2>
                <button onClick={() => speak(`${w.word}. ${w.definition}`)} aria-label={`Hear ${w.word}`} className="grid size-11 place-items-center rounded-full border-2 border-border text-xl">🔊</button>
              </div>
              <p>{w.definition}</p>
              <p className="text-text-muted">{w.sentence}</p>
              <p className="mt-1 text-sm font-semibold">{w.mastered ? '🌟 Mastered' : `Strength ${w.box} of 5`}</p>
            </Card>
          </li>
        ))}
      </ul>
    </Screen>
  )
}
