'use client'
import { Loading } from '@/components/Loading'
import { useCallback, useEffect, useState } from 'react'
import { Axolotl } from '@/components/Axolotl'
import { useLearner } from '@/components/Learner'
import { Card, LoadError, Screen } from '@/components/ui'
import { timeLeft, utcDate } from '@/lib/dates'
import type { Outfit } from '@/lib/learner'
import { BANDS, nickname } from '@/lib/names'
import { rpc } from '@/lib/supabase'

type League = { band: number; on_leaderboard: boolean; week_ends: string; rows: { adj: number; animal: number; color: string; outfit: Outfit; xp: number; me: boolean; crown: boolean }[] }

export default function LeaguePage() {
  const { id } = useLearner()
  const [league, setLeague] = useState<League>()
  const [error, setError] = useState('')
  const load = useCallback(() => rpc<League>('get_league', { p_learner: id }).then((l) => { setLeague(l); setError('') }, (e) => setError(e.message)), [id])
  useEffect(() => { void load() }, [load])
  if (error) return <Screen><LoadError title="Couldn’t load the league" message={error} onRetry={() => { setError(''); void load() }} /></Screen>
  if (!league) return <Screen className="flex flex-col"><Loading /></Screen>
  return (
    <Screen className="space-y-4">
      <div className="rounded-3xl bg-sunny p-4 text-center text-ink shadow-card">
        <span aria-hidden className="text-4xl">🏆</span>
        <h1 className="text-3xl font-extrabold">{BANDS[league.band]} league</h1>
        {league.on_leaderboard && <p className="font-semibold">Ends in {timeLeft(utcDate(league.week_ends))}.{!league.rows.some((r) => r.me) && ' Earn XP to join this week’s board.'}</p>}
      </div>
      {!league.on_leaderboard ? (
        <Card>This profile is not on leaderboards. A grown-up can turn that on in the grown-ups area.</Card>
      ) : (
        <>
          {league.rows.length === 0 && <Card className="text-center">No one is on the board yet. Finish a lesson to be first!</Card>}
          <ol className="space-y-2">
            {league.rows.map((r, i) => (
              <li key={i} className={`flex animate-rise items-center gap-3 rounded-2xl border-4 bg-surface p-2 shadow-card ${r.me ? 'border-node-current-ring' : 'border-border/30'}`}>
                <b className="w-9 text-center text-lg">{i < 3 ? <><span aria-hidden className="text-2xl">{['🥇', '🥈', '🥉'][i]}</span><span className="sr-only">{i + 1}</span></> : i + 1}</b>
                <Axolotl size={44} color={r.color} outfit={r.outfit} still label="" />
                <span className="flex-1 font-semibold">{nickname(r.adj, r.animal)}{r.me && ' (you)'}{r.crown && <span title="Won last week"> 👑<span className="sr-only"> won last week</span></span>}</span>
                <span className="font-bold">{r.xp} XP</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </Screen>
  )
}
