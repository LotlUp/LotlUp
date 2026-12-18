'use client'
import { useEffect, useState } from 'react'
import { Axolotl } from '@/components/Axolotl'
import { useLearner } from '@/components/Learner'
import { Alert, Card, Screen } from '@/components/ui'
import { timeLeft, utcDate } from '@/lib/dates'
import type { Outfit } from '@/lib/learner'
import { BANDS, nickname } from '@/lib/names'
import { rpc } from '@/lib/supabase'

type League = { band: number; on_leaderboard: boolean; week_ends: string; rows: { adj: number; animal: number; color: string; outfit: Outfit; xp: number; me: boolean; crown: boolean }[] }

export default function LeaguePage() {
  const { id } = useLearner()
  const [league, setLeague] = useState<League>()
  const [error, setError] = useState('')
  useEffect(() => { rpc<League>('get_league', { p_learner: id }).then(setLeague, (e) => setError(e.message)) }, [id])
  if (error) return <Screen><Alert title="Couldn’t load the league">{error}</Alert></Screen>
  if (!league) return <Screen><p role="status">Loading…</p></Screen>
  return (
    <Screen className="space-y-4">
      <h1 className="text-2xl font-bold">{BANDS[league.band]} league</h1>
      {!league.on_leaderboard ? (
        <Card>This profile is not on leaderboards. A grown-up can turn that on in the grown-ups area.</Card>
      ) : (
        <>
          <p className="text-text-muted">Ends in {timeLeft(utcDate(league.week_ends))}. Earn XP to join this week’s board.</p>
          <ol className="space-y-2">
            {league.rows.map((r, i) => (
              <li key={i} className={`flex items-center gap-3 rounded-2xl border-2 bg-surface p-2 ${r.me ? 'border-node-current-ring' : 'border-border'}`}>
                <b className="w-8 text-center">{i + 1}</b>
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
