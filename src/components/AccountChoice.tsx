'use client'
// Age first, then who the account is for. Used before sign-up and when a new account hasn't chosen yet.
import { useState, useSyncExternalStore } from 'react'
import { isAdult, isTeenOrOlder, type Pending } from '@/lib/learner'
import { AgeScreen } from './AgeScreen'
import { Button } from './ui'

const YOUNG = 'age-young' // a "no" sticks for this tab, so the answer can't simply be changed

export function AccountChoice({ onChoose }: { onChoose: (p: Pending) => void }) {
  const [born, setBorn] = useState<{ year: number; month: number }>()
  const [grownup, setGrownup] = useState(false)
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false)
  if (!mounted) return null
  let young = false
  try { young = sessionStorage.getItem(YOUNG) === '1' } catch {}
  const under13 = born ? !isTeenOrOlder(born.year, born.month) : young

  if (under13 && !grownup) return (
    <div className="space-y-4 text-center">
      <p className="text-xl font-bold">Ask a grown-up to set up LotlUp</p>
      <p>Hand the device to a parent or teacher. Nothing about you has been saved.</p>
      <Button className="w-full" onClick={() => setGrownup(true)}>I’m the grown-up</Button>
    </div>
  )
  if (!born && !under13) return <AgeScreen onDone={(year, month) => {
    if (!isTeenOrOlder(year, month)) { try { sessionStorage.setItem(YOUNG, '1') } catch {} }
    setBorn({ year, month })
  }} />

  const adult = grownup || (born ? isAdult(born.year, born.month) : false)
  return (
    <div className="space-y-3">
      <p className="text-center font-semibold">Who is this account for?</p>
      {!grownup && born && <Button className="w-full" onClick={() => onChoose({ kind: 'self', ...born })}>Me, I’m learning</Button>}
      {adult && <Button variant="secondary" className="w-full" onClick={() => onChoose({ kind: 'parent' })}>I’m a parent: add my children</Button>}
      {adult && <Button variant="secondary" className="w-full" onClick={() => onChoose({ kind: 'teacher' })}>I’m a teacher: run a class</Button>}
    </div>
  )
}
