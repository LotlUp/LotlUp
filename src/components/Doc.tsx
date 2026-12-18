import Link from 'next/link'
import type { ReactNode } from 'react'
import { Screen } from './ui'

export function Doc({ title, draft, children }: { title: string; draft?: boolean; children: ReactNode }) {
  return (
    <Screen wide className="space-y-4 [&_h2]:text-xl [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-6">
      <Link href="/" className="font-semibold underline">← Home</Link>
      <h1 className="text-3xl font-bold">{title}</h1>
      {draft && <p className="rounded-xl border-2 border-border bg-surface p-3 font-semibold">Draft. This has not been reviewed by a lawyer and is not in force yet.</p>}
      {children}
    </Screen>
  )
}
