import { describe, expect, it } from 'vitest'
import { freshDb } from './harness'

describe('every question the app can ask', () => {
  it('has a prompt, distinct choices and the right answer among them', async () => {
    const db = await freshDb()
    const { rows: pairs } = await db.query<{ id: string; t: string }>(`select w.id, t from app.words w, unnest(app.types_for(w)) t order by 1, 2`)
    expect(pairs.length).toBeGreaterThan(5000)
    const bad: string[] = []
    for (const { id, t } of pairs) {
      const { rows } = await db.query<{ q: { prompt: string | null; choices: (string | null)[]; a: number } }>('select app.question($1, $2) as q', [id, t])
      const { prompt, choices, a } = rows[0].q
      const want = t === 'feel' ? 3 : 4
      if (!prompt || choices.length !== want || choices.some((c) => !c) || new Set(choices).size !== want || !(a >= 0 && a < want))
        bad.push(`${id} ${t}: ${JSON.stringify(rows[0].q)}`)
      if (t === 'blank' && !prompt?.includes('_____')) bad.push(`${id} blank has no gap: ${prompt}`)
    }
    expect(bad).toEqual([])
  }, 300_000)
})
