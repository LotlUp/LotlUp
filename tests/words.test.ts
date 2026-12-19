import { describe, expect, it } from 'vitest'
import { load, parse } from '../scripts/build-seed.ts'
import { freshDb } from './harness'

const header = (grade: number) => `# grade: ${grade}\n# status: draft\n# source: test\n# license: original\n`
const unit = (first: string) => [first, ...'bcdefghij'.split('').map((c) => `${c}word||meaning ${c}|A ${c}word here.|||x,y,z`)].join('\n')
const read = (grade: number, first: string) => () => parse(header(grade) + unit(first), 'test.txt')

describe('word files', () => {
  it('load, with at least six units of ten for every grade', () => {
    const files = load()
    expect(files).toHaveLength(13)
    for (const f of files) expect(f.words.length).toBeGreaterThanOrEqual(60)
  })
  it('refuse the mistakes that would make a question unfair', () => {
    expect(read(2, 'sea||salt water|The sea is wide.|||see,sad,set')).toThrow(/sounds exactly/)
    expect(read(2, 'map||a drawing of places|Read the map.|||mop,mop,mat')).toThrow(/differ/)
    expect(read(2, 'map||meaning b|Read the map.|||mop,mad,mat')).toThrow(/share a definition/)
    expect(read(6, 'audible||able to be heard|It was audible.||||son=sound')).toThrow(/spelled inside/)
    expect(() => parse(header(4) + 'one||a thing|one here.', 'test.txt')).toThrow(/10 words/)
  })
})

describe('wrong answers', () => {
  it('are the same kind of word as the right one, so grammar does not give it away', async () => {
    const db = await freshDb()
    const words = load().flatMap((f) => f.words)
    const kindOfWord = new Map(words.map((w) => [w.word, w.kind]))
    const kindOfDefinition = new Map(words.map((w) => [w.definition, w.kind]))
    for (const w of words.filter((w) => w.grade >= 4)) {
      const { rows } = await db.query<{ d: { choices: string[] }; m: { choices: string[] } }>(
        `select app.question($1, 'definition') as d, app.question($1, 'context') as m`, [w.id])
      for (const c of rows[0].d.choices) expect(kindOfWord.get(c), `${w.word}: ${c}`).toBe(w.kind)
      for (const c of rows[0].m.choices) expect(kindOfDefinition.get(c), `${w.word}: ${c}`).toBe(w.kind)
    }
  }, 300_000)
})

describe('near-identical words', () => {
  it('are never offered against each other, so there is one right answer', async () => {
    const db = await freshDb()
    const words = load().flatMap((f) => f.words)
    const alike = (a: (typeof words)[number], b: (typeof words)[number]) => a.id !== b.id && a.grade === b.grade &&
      [[a.synonym, b.synonym], [a.antonym, b.antonym], [a.synonym, b.word], [b.synonym, a.word]].some(([x, y]) => !!x && x === y)
    let checked = 0
    for (const w of words.filter((w) => w.grade >= 4)) {
      const close = words.filter((x) => alike(x, w))
      if (!close.length) continue
      const near = new Set(close.flatMap((x) => [x.word, x.synonym]).filter(Boolean))
      const opposites = new Set(close.map((x) => x.antonym).filter(Boolean))
      const types = ['definition', 'blank', ...(w.synonym ? ['synonym'] : []), ...(w.antonym ? ['antonym'] : [])]
      for (const type of types) {
        const { rows } = await db.query<{ q: { choices: string[]; a: number } }>('select app.question($1, $2) as q', [w.id, type])
        const { choices, a } = rows[0].q
        expect(choices, `${w.word} ${type}`).toHaveLength(4)
        for (const c of choices.filter((_, i) => i !== a)) {
          if (type !== 'antonym') expect(near.has(c), `${w.word} ${type}: ${c}`).toBe(false) // a synonym is a fair wrong opposite
          if (type === 'antonym') expect(opposites.has(c), `${w.word} ${type}: ${c}`).toBe(false)
        }
      }
      checked++
    }
    expect(checked).toBeGreaterThan(50)
    // A word two steps away ("adept" is close to a word that is close to "nimble"): ask often enough to be sure.
    const nimble = words.find((w) => w.word === 'nimble')!
    const near = new Set(words.filter((x) => alike(x, nimble)).flatMap((x) => [x.word, x.synonym]))
    for (const type of ['definition', 'blank']) {
      const { rows } = await db.query<{ q: { choices: string[]; a: number } }>('select app.question($1, $2) as q from generate_series(1, 400)', [nimble.id, type])
      const offered = new Set(rows.flatMap(({ q }) => q.choices.filter((_, i) => i !== q.a)))
      expect([...offered].filter((c) => near.has(c)), type).toEqual([])
    }
  }, 300_000)
})
