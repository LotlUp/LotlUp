'use client' // reads the public Supabase config, which lives in a client module
import Link from 'next/link'
import { Axolotl } from '@/components/Axolotl'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Screen, linkButton } from '@/components/ui'
import { brand } from '@/config/brand'
import { configured } from '@/lib/supabase'

// Signed-in visitors never see this page: src/proxy.ts sends them on. Nothing here touches Supabase.
export default function Landing() {
  return (
    <Screen className="flex flex-col justify-center gap-6">
      <div className="flex justify-end gap-3">
        <ThemeToggle />
        <Link href="/login" className={`${linkButton} min-h-10 border-2 border-border bg-surface text-sm`}>Sign in</Link>
      </div>
      <div className="flex flex-col items-center gap-3 rounded-3xl bg-surface p-6 text-center">
        <Axolotl size={160} />
        <h1 className="text-4xl font-bold">{brand.appName}</h1>
        <p className="text-lg">{brand.tagline}</p>
      </div>
      <ul className="space-y-2 pl-7 -indent-7 [&_span]:mr-2">
        <li><span aria-hidden>📚</span>Short word lessons for kindergarten to grade 12</li>
        <li><span aria-hidden>🔁</span>Words come back just when they are about to be forgotten</li>
        <li><span aria-hidden>🎩</span>Earn coins and dress up {brand.mascotName} the {brand.mascotSpecies}</li>
        <li><span aria-hidden>🛡️</span>No ads, no chat, no in-app purchases</li>
      </ul>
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
      <p className="flex flex-wrap justify-center gap-4 text-sm"><Link href="/legal/privacy" className="underline">Privacy</Link><Link href="/legal/terms" className="underline">Terms</Link><Link href="/legal/accessibility" className="underline">Accessibility</Link><Link href="/help" className="underline">Help</Link></p>
    </Screen>
  )
}
