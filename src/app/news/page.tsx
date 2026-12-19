import type { Metadata } from 'next'
import Link from 'next/link'
import { brand } from '@/config/brand'
import { Card, Screen, linkButton } from '@/components/ui'

export const metadata: Metadata = { title: `What’s new · ${brand.appName}` }

const UPDATES = [
  ['December 2026', 'Events', ['Join a weekly challenge, weekend specials, the Team Reef goal and season events.', 'Earn badges and collect prizes.', 'New hats, glasses, a necklace and two backgrounds in the shop.']],
  ['December 2026', 'A fresh look', ['A new home path, new navigation and a brighter welcome page.', 'Confetti and gentle sounds (turn sound off under Me).']],
  ['December 2026', 'More words', ['About 150 words for every grade.', 'Grown-ups can see the last seven days and tricky words.']],
] as const

export default function News() {
  return (
    <Screen className="space-y-4">
      <h1 className="text-3xl font-extrabold">What’s new</h1>
      {UPDATES.map(([when, title, lines]) => (
        <Card key={title}>
          <p className="text-xs font-bold uppercase tracking-wide text-text-muted">{when}</p>
          <h2 className="text-xl font-extrabold">{title}</h2>
          <ul className="list-disc pl-5">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        </Card>
      ))}
      <Link href="/" className={`${linkButton} border-2 border-border bg-surface`}>Back</Link>
    </Screen>
  )
}
