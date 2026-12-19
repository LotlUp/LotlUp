'use client'
import { Axolotl } from '@/components/Axolotl'
import { Button, Screen } from '@/components/ui'

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <Screen className="flex flex-col items-center justify-center gap-4 text-center">
      <Axolotl size={180} pose="encouraging" />
      <h1 className="text-3xl font-extrabold">Something went wrong</h1>
      <p>Your progress is saved. Try that again.</p>
      <Button className="w-full" onClick={reset}>Try again</Button>
    </Screen>
  )
}
