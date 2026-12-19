import Link from 'next/link'
import { Axolotl } from '@/components/Axolotl'
import { Screen, linkButton } from '@/components/ui'

export default function NotFound() {
  return (
    <Screen className="flex flex-col items-center justify-center gap-4 text-center">
      <Axolotl size={180} pose="sleeping" />
      <h1 className="text-3xl font-extrabold">This page swam away</h1>
      <p>Let’s get you back.</p>
      <Link href="/" className={`${linkButton} w-full bg-primary text-on-primary`}>Go home</Link>
    </Screen>
  )
}
