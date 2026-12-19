'use client' // reads the public Supabase config, which lives in a client module
import Link from 'next/link'
import { Axolotl } from '@/components/Axolotl'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Screen, linkButton } from '@/components/ui'
import { brand } from '@/config/brand'
import { configured } from '@/lib/supabase'

const STEPS = [
  ['📚', 'Learn', 'A few new words at a time, with pictures and read-aloud for younger learners.'],
  ['🔁', 'Remember', 'Words come back just when they are about to be forgotten.'],
  ['🎩', 'Celebrate', 'Earn coins and dress up your axolotl.'],
]
const FEATURES = [
  ['🎉', 'Events to join', 'A new challenge every week, weekend specials, team goals and season events.'],
  ['🏅', 'Badges and streaks', 'Small wins that add up, with streak freezes for busy days.'],
  ['👪', 'For grown-ups', 'See the last seven days and the words that need another look.'],
  ['🛡️', 'Safe by design', 'No ads, no chat and no in-app purchases.'],
]

// Signed-in visitors never see this page: src/proxy.ts sends them on. Nothing here touches Supabase.
export default function Landing() {
  return (
    <Screen wide className="flex flex-col gap-8">
      <div className="flex items-center justify-end gap-3">
        <ThemeToggle />
        <Link href="/login" className={`${linkButton} min-h-10 border-2 border-border bg-surface text-sm`}>Sign in</Link>
      </div>
      <div className="flex animate-rise flex-col items-center gap-3 rounded-[2.5rem] bg-lagoon p-8 text-center text-ink shadow-card">
        <Axolotl size={180} outfit={{ background: 'bubbles', hat: 'crown_flowers' }} />
        <h1 className="text-5xl font-extrabold">{brand.appName}</h1>
        <p className="text-xl font-bold">{brand.tagline}</p>
        <p className="max-w-md">Short, cheerful vocabulary lessons for kindergarten to grade 12, with {brand.mascotName} the {brand.mascotSpecies} cheering you on.</p>
        {configured && <Link href="/start" className={`${linkButton} mt-2 w-full max-w-xs bg-primary text-on-primary`}>Get started</Link>}
      </div>
      <section aria-labelledby="how" className="space-y-3">
        <h2 id="how" className="text-center text-2xl font-extrabold">How it works</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {STEPS.map(([emoji, title, text], i) => (
            <li key={title} className="rounded-3xl bg-surface p-4 text-center shadow-card">
              <span aria-hidden className="mx-auto grid size-16 place-items-center rounded-full bg-surface-muted text-3xl">{emoji}</span>
              <h3 className="mt-2 font-extrabold">{i + 1}. {title}</h3>
              <p className="text-sm text-text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="inside" className="space-y-3">
        <h2 id="inside" className="text-center text-2xl font-extrabold">What’s inside</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {FEATURES.map(([emoji, title, text]) => (
            <li key={title} className="flex gap-3 rounded-3xl bg-surface p-4 shadow-card">
              <span aria-hidden className="text-3xl">{emoji}</span>
              <div><h3 className="font-extrabold">{title}</h3><p className="text-sm text-text-muted">{text}</p></div>
            </li>
          ))}
        </ul>
      </section>
      {configured ? (
        <div className="space-y-3">
          <Link href="/start" className={`${linkButton} bg-primary text-on-primary`}>Get started</Link>
          <Link href="/login" className={`${linkButton} border-2 border-border bg-surface`}>I already have an account</Link>
        </div>
      ) : (
        <p role="alert" className="rounded-xl border-2 border-border bg-surface p-4">
          Supabase isn’t configured yet. Copy <code>.env.example</code> to <code>.env.local</code>, fill it in, then restart the server.
        </p>
      )}
      <p className="flex flex-wrap justify-center gap-4 text-sm"><Link href="/legal/privacy" className="underline">Privacy</Link><Link href="/legal/terms" className="underline">Terms</Link><Link href="/legal/accessibility" className="underline">Accessibility</Link><Link href="/news" className="underline">What’s new</Link><Link href="/help" className="underline">Help</Link></p>
    </Screen>
  )
}
