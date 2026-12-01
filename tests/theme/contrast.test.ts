// WCAG AA contrast for every text/background pair the LotlUp palette rule allows:
//   light colors are fills with ink text; "-strong" colors carry white text or are text on cream/white.
// Normal text needs 4.5:1; large text and UI borders need 3:1.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../../src/app/globals.css', import.meta.url), 'utf8')
const root = css.slice(css.indexOf(':root {'), css.indexOf('@theme'))
const hex = Object.fromEntries([...root.matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})\b/g)].map((m) => [m[1], m[2]]))

function luminance(h: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const fills = ['pink', 'lagoon', 'sunny', 'grape', 'sky', 'leaf', 'coral', 'mist']
const strong = ['pink-strong', 'lagoon-strong', 'grape-strong', 'sky-strong', 'leaf-strong', 'error-strong', 'ink-soft']
const pages = ['cream', 'surface']

const pairs: [fg: string, bg: string, min: number, why: string][] = [
  ...fills.map((f): [string, string, number, string] => ['ink', f, 4.5, 'ink text on a light fill']),
  ...strong.map((s): [string, string, number, string] => ['surface', s, 4.5, 'white text on a strong fill']),
  ...strong.flatMap((s) => pages.map((p): [string, string, number, string] => [s, p, 4.5, 'strong color as text on cream/white'])),
  ...pages.map((p): [string, string, number, string] => ['ink', p, 4.5, 'body text']),
  // Dark mode: white/mist text on ink and night; light fills as text/lines on ink.
  ...['ink', 'night', 'ink-soft'].flatMap((bg) => ['surface', 'mist'].map((fg): [string, string, number, string] => [fg, bg, 4.5, 'dark-mode text'])),
  ...fills.filter((f) => f !== 'mist').map((f): [string, string, number, string] => [f, 'ink', 4.5, 'dark-mode accent text on ink']),
  // UI borders.
  ...['cream', 'surface', 'ink', 'night'].map((bg): [string, string, number, string] => ['line', bg, 3, 'UI border']),
]

describe('LotlUp palette contrast (WCAG AA)', () => {
  it('reads every palette token from globals.css', () => {
    for (const name of [...fills, ...strong, ...pages, 'ink', 'line', 'night']) expect(hex[name], name).toMatch(/^#[0-9A-Fa-f]{6}$/)
  })
  it.each(pairs)('%s on %s ≥ %s:1 (%s)', (fg, bg, min) => {
    expect(contrast(hex[fg], hex[bg])).toBeGreaterThanOrEqual(min)
  })
  it('matches known WCAG reference values', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2)
  })
})
