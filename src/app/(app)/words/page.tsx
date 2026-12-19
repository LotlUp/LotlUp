'use client'
import { Loading } from '@/components/Loading'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { Axolotl } from '@/components/Axolotl'
import { useLearner } from '@/components/Learner'
import { Card, LoadError, Screen, linkButton } from '@/components/ui'
import { speak } from '@/lib/speak'
import { rpc } from '@/lib/supabase'

type Met = { word: string; emoji: string | null; definition: string; sentence: string; box: number; mastered: boolean }

export default function Words() {
  const { id } = useLearner()
  const [words, setWords] = useState<Met[]>()
  const [error, setError] = useState('')
  const load = useCallback(() => rpc<Met[]>('get_words', { p_learner: id }).then((w) => { setWords(w); setError('') }, (e) => setError(e.message)), [id])
  useEffect(() => { void load() }, [load])
  return (
    <Screen className="space-y-3">
      <h1 className="text-3xl font-extrabold">My words</h1>
      {!!words?.length && (
        <dl className="grid grid-cols-2 gap-3">
          <Card className="text-center"><dt className="text-sm text-text-muted">Met</dt><dd className="text-3xl font-extrabold">{words.length}</dd></Card>
          <Card className="text-center"><dt className="text-sm text-text-muted">Mastered</dt><dd className="text-3xl font-extrabold">{words.filter((w) => w.mastered).length}</dd></Card>
        </dl>
      )}
      {error && <LoadError title="Couldn’t load your words" message={error} onRetry={() => { setError(''); void load() }} />}
      {!words && !error && <Loading />}
      {words?.length === 0 && (
        <Card className="flex flex-col items-center gap-2 text-center">
          <Axolotl size={140} pose="sleeping" />
          <p className="font-semibold">Words you meet in lessons show up here.</p>
          <Link href="/learn" className={`${linkButton} w-full bg-primary text-on-primary`}>Start a lesson</Link>
        </Card>
      )}
      <ul className="space-y-3">
        {words?.map((w) => (
          <li key={w.word}>
            <Card>
              <div className="flex items-center gap-3">
                {w.emoji && <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface-muted text-2xl">{w.emoji}</span>}
                <h2 className="flex-1 font-word text-xl font-bold">{w.word}</h2>
                <button onClick={() => speak(`${w.word}. ${w.definition}`)} aria-label={`Hear ${w.word}`} className="grid size-11 place-items-center rounded-full bg-surface-muted text-xl">🔊</button>
              </div>
              <p className="mt-2">{w.definition}</p>
              <p className="text-text-muted">{w.sentence}</p>
              <div className="mt-2 flex items-center gap-2 text-sm font-bold">
                <span aria-hidden className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <span key={n} className={`h-2 w-6 rounded-full ${n <= w.box ? 'bg-success' : 'bg-track'}`} />)}</span>
                <span>{w.mastered ? '🌟 Mastered' : <span className="sr-only">Strength {w.box} of 5</span>}</span>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </Screen>
  )
}
