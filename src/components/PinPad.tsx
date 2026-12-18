'use client'
import { useState } from 'react'
import { PIN_PICTURES } from '@/lib/names'
import { speak, soundOn } from '@/lib/speak'

/** Three pictures, in order. Calls onDone with their positions, then clears. */
export function PinPad({ label, onDone }: { label: string; onDone: (pin: number[]) => void }) {
  const [pin, setPin] = useState<number[]>([])
  function tap(i: number) {
    if (soundOn()) speak(PIN_PICTURES[i][1])
    const next = [...pin, i]
    if (next.length === 3) { setPin([]); onDone(next) } else setPin(next)
  }
  return (
    <fieldset className="space-y-3">
      <legend className="w-full text-center font-semibold">{label}</legend>
      <p className="text-center text-4xl" aria-live="polite">
        {[0, 1, 2].map((i) => <span key={i} className="mx-1">{pin[i] === undefined ? '○' : PIN_PICTURES[pin[i]][0]}</span>)}
        <span className="sr-only">{pin.length} of 3 picked</span>
      </p>
      <div className="grid grid-cols-4 gap-2">
        {PIN_PICTURES.map(([emoji, name], i) => (
          <button type="button" key={name} onClick={() => tap(i)} aria-label={name} className="min-h-16 rounded-xl border-2 border-border bg-surface text-4xl">{emoji}</button>
        ))}
      </div>
      {pin.length > 0 && <button type="button" onClick={() => setPin(pin.slice(0, -1))} className="w-full text-center font-semibold underline">Undo</button>}
    </fieldset>
  )
}
