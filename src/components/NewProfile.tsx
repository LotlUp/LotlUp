'use client'
// Makes a learner profile: preset nickname, grade and (for children) a picture PIN.
import { useState } from 'react'
import { ADJECTIVES, ANIMALS, gradeName, nickname } from '@/lib/names'
import { rpc } from '@/lib/supabase'
import { PinPad } from './PinPad'
import { Alert, Button } from './ui'

const roll = () => ({ adj: Math.floor(Math.random() * ADJECTIVES.length), animal: Math.floor(Math.random() * ANIMALS.length) })

export function NewProfile({ needsPin, onDone }: { needsPin: boolean; onDone: (id: string) => void }) {
  const [name, setName] = useState(roll)
  const [grade, setGrade] = useState('')
  const [pin, setPin] = useState<number[]>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try { onDone(await rpc<string>('create_learner_profile', { p_adj: name.adj, p_animal: name.animal, p_grade: Number(grade), p_pin: needsPin ? pin : null })) }
    catch (e) { setError((e as Error).message); setBusy(false) }
  }
  return (
    <form onSubmit={create} className="space-y-4">
      <div className="text-center">
        <p className="text-sm text-text-muted">Nickname</p>
        <p className="text-2xl font-bold" aria-live="polite">{nickname(name.adj, name.animal)}</p>
        <button type="button" onClick={() => setName(roll())} className="font-semibold underline">🎲 Another one</button>
      </div>
      <label className="block">
        <span className="mb-1 block font-semibold">School grade</span>
        <select required value={grade} onChange={(e) => setGrade(e.target.value)} className="min-h-12 w-full rounded-xl border-2 border-border bg-surface px-3 text-text">
          <option value="">Choose a grade</option>
          {Array.from({ length: 13 }, (_, g) => <option key={g} value={g}>{gradeName(g)}</option>)}
        </select>
      </label>
      {needsPin && (pin
        ? <p className="text-center font-semibold">Picture code saved ✓ <button type="button" className="underline" onClick={() => setPin(undefined)}>Change</button></p>
        : <PinPad label="Pick 3 pictures as a secret code" onDone={setPin} />)}
      {error && <Alert title="Couldn’t add the profile">{error}</Alert>}
      <Button type="submit" className="w-full" disabled={busy || !grade || (needsPin && !pin)}>{busy ? 'Saving…' : 'Add profile'}</Button>
    </form>
  )
}
