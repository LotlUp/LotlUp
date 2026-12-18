// Theme acceptance checks: UI colors stay in the token file, and WCAG AA contrast for every text pairing we use.
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8')
const raw = Object.fromEntries([...css.matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]))

/** Semantic tokens for light (@theme) and dark (the [data-theme="dark"] block), resolved to hex. */
function tokens(block: string) {
  return Object.fromEntries([...block.matchAll(/--color-([a-z0-9-]+):\s*var\(--([a-z0-9-]+)\)/g)].map((m) => [m[1], raw[m[2]]]))
}
const light = tokens(css.slice(css.indexOf('@theme'), css.indexOf('@media')))
const dark = { ...light, ...tokens(css.slice(css.indexOf(':root[data-theme="dark"]'))) }

function lum(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

// [text token, background token, minimum]: 4.5 for body text, 3 for icons and large UI.
const pairs: [string, string, number][] = [
  ['text', 'bg', 4.5], ['text', 'surface', 4.5], ['text-muted', 'bg', 4.5], ['text-muted', 'surface', 4.5],
  ['text', 'surface-muted', 4.5], ['text-muted', 'locked-bg', 4.5],
  ['on-primary', 'primary', 4.5], ['on-success', 'success', 4.5], ['on-danger', 'danger', 4.5], ['on-accent', 'accent', 4.5],
  ['on-locked', 'locked-bg', 4.5], ['locked', 'locked-bg', 1.9], // locked icon is decorative; state is also in the label
  ['focus', 'bg', 3], ['focus', 'surface', 3],
  ['text', 'sidebar', 4.5], ['text', 'nav-active', 4.5], ['nav-active-border', 'sidebar', 3], ['nav-active-border', 'nav-active', 3],
  ['ring-progress', 'track', 1.5], ['ring-progress', 'surface', 3],
]

describe('theme tokens', () => {
  it('keeps UI colors in globals.css and avatar illustration colors in the artwork', () => {
    const colorSources = ['src/app/globals.css', 'src/app/manifest.ts', 'src/components/Avatar.tsx', 'src/lib/avatar.ts']
    const hits = execSync(`grep -rnE "#[0-9A-Fa-f]{3,8}\\b" src --include=*.ts --include=*.tsx --include=*.css || true`, { encoding: 'utf8' })
      .split('\n').filter((l) => l && !colorSources.some((path) => l.startsWith(path + ':')))
    expect(hits).toEqual([])
  })
  it('uses exactly the LotlUp palette values', () => {
    expect(raw).toMatchObject({ pink: '#FF7EB6', 'pink-strong': '#C2185B', lagoon: '#2DD4BF', 'lagoon-strong': '#0F766E', sunny: '#FFD23F',
      grape: '#A78BFA', 'grape-strong': '#6D28D9', sky: '#38BDF8', 'sky-strong': '#0369A1', leaf: '#4ADE80', 'leaf-strong': '#15803D',
      coral: '#FB7185', 'error-strong': '#B91C1C', cream: '#FFF8F1', surface: '#FFFFFF', ink: '#1F1B2E', 'ink-soft': '#4B4560' })
  })
  for (const [mode, t] of [['light', light], ['dark', dark]] as const) {
    it.each(pairs)(`${mode}: %s on %s ≥ %s:1`, (fg, bg, min) => {
      expect(t[fg], fg).toBeDefined()
      expect(t[bg], bg).toBeDefined()
      expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(min)
    })
  }
  it('never uses the primary/danger fill as a text color', () => {
    const hits = execSync(`grep -rnE "text-(primary|danger)\\b" src || true`, { encoding: 'utf8' }).trim()
    expect(hits).toBe('')
  })
})
