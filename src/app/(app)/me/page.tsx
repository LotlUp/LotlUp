'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Axolotl } from '@/components/Axolotl'
import { useLearner } from '@/components/Learner'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button, Card, Screen, linkButton } from '@/components/ui'
import { gradeName, nickname } from '@/lib/names'
import { setSound, soundOn, speak } from '@/lib/speak'
import { signOut } from '@/lib/supabase'

export default function Me() {
  const { home, look } = useLearner()
  const [sound, set] = useState(soundOn)
  const stats = [['⭐ XP', home.xp], ['🔥 Streak', home.streak], ['🏅 Best streak', home.longest_streak], ['🌟 Words mastered', home.mastered], ['📖 Words met', home.seen], ['❄️ Freezes', home.freezes]]
  return (
    <Screen className="space-y-4">
      <div className="flex flex-col items-center gap-1">
        <Axolotl size={160} color={look.color} outfit={look.outfit} />
        <h1 className="text-2xl font-bold">{nickname(home.adj, home.animal)}</h1>
        <p className="text-text-muted">{gradeName(home.grade)}</p>
      </div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map(([name, value]) => <Card key={name} className="text-center"><dt className="text-sm text-text-muted">{name}</dt><dd className="text-2xl font-bold">{value}</dd></Card>)}
      </dl>
      <Card className="flex items-center justify-between gap-3">
        <span className="font-semibold">Sound</span>
        <Button variant={sound ? 'success' : 'secondary'} aria-pressed={sound} onClick={() => { setSound(!sound); set(!sound); if (!sound) speak('Sound on') }}>{sound ? 'On' : 'Off'}</Button>
      </Card>
      <Card className="flex items-center justify-between gap-3"><span className="font-semibold">Light or dark</span><ThemeToggle /></Card>
      <Link href="/profiles" className={`${linkButton} border-2 border-border bg-surface`}>Switch player</Link>
      <Link href="/grownups" className={`${linkButton} border-2 border-border bg-surface`}>Grown-ups area</Link>
      <Link href="/news" className={`${linkButton} border-2 border-border bg-surface`}>What’s new</Link>
      <Link href="/help" className={`${linkButton} border-2 border-border bg-surface`}>Help</Link>
      <Button variant="secondary" className="w-full" onClick={signOut}>Sign out</Button>
    </Screen>
  )
}
