import { describe, expect, it } from 'vitest'
import { load, parse } from '../scripts/build-seed.ts'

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
