'use client'
// A neutral age question: month and year only, asked before anything else is typed.
import { useState } from 'react'
import { Button } from './ui'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const select = 'min-h-12 w-full rounded-xl border-2 border-border bg-surface px-3 text-text'

export function AgeScreen({ onDone }: { onDone: (year: number, month: number) => void }) {
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const now = new Date().getFullYear()
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (month && year) onDone(Number(year), Number(month)) }}>
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="mb-2 w-full text-center font-semibold">When were you born?</legend>
        <label><span className="sr-only">Month</span>
          <select required value={month} onChange={(e) => setMonth(e.target.value)} className={select}>
            <option value="">Month</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </label>
        <label><span className="sr-only">Year</span>
          <select required value={year} onChange={(e) => setYear(e.target.value)} className={select}>
            <option value="">Year</option>
            {Array.from({ length: 100 }, (_, i) => now - i).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
      </fieldset>
      <Button type="submit" className="w-full">Next</Button>
    </form>
  )
}
