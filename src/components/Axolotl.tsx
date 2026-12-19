// Lotl the axolotl: original layered SVG art. Colors come from the palette tokens so every theme matches.
import { brand } from '@/config/brand'
import type { Outfit } from '@/lib/learner'

export type Pose = 'idle' | 'celebrating' | 'encouraging' | 'sleeping'
export const COLORS: Record<string, [string, string]> = {
  pink: ['pink', 'pink-strong'], coral: ['coral', 'error-strong'], sunny: ['sunny', 'coral'], leaf: ['leaf', 'leaf-strong'],
  lagoon: ['lagoon', 'lagoon-strong'], sky: ['sky', 'sky-strong'], grape: ['grape', 'grape-strong'],
}
const MOTION: Record<Pose, string> = {
  idle: 'motion-safe:animate-bob', celebrating: 'motion-safe:animate-cheer', encouraging: 'motion-safe:animate-nod', sleeping: 'motion-safe:animate-breathe',
}
const v = (name: string) => `var(--${name})`
const star = (x: number, y: number, r: number) => Array.from({ length: 10 }, (_, i) => {
  const a = (Math.PI / 5) * i - Math.PI / 2, d = i % 2 ? r / 2.3 : r
  return `${(x + d * Math.cos(a)).toFixed(1)},${(y + d * Math.sin(a)).toFixed(1)}`
}).join(' ')

function Background({ id }: { id?: string }) {
  if (id === 'bubbles') return (
    <g fill={v('sky')} opacity="0.55">{[[22, 40, 11], [40, 18, 6], [178, 30, 9], [188, 62, 5], [14, 130, 7], [182, 150, 12]].map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}</g>
  )
  if (id === 'seaweed') return (
    <g fill="none" stroke={v('leaf-strong')} strokeWidth="8" strokeLinecap="round" opacity="0.8">
      <path d="M18 198q-14-28 4-50t0-50" /><path d="M36 198q10-20-2-38" /><path d="M184 198q14-30-4-52t4-46" />
    </g>
  )
  if (id === 'night_sky') return (
    <g><rect width="200" height="200" rx="28" fill={v('night')} />
      <g fill={v('sunny')}>{[[26, 30, 7], [170, 24, 5], [182, 92, 6], [20, 104, 4], [52, 16, 4]].map(([x, y, r]) => <polygon key={`${x}-${y}`} points={star(x, y, r)} />)}</g>
    </g>
  )
  if (id === 'sunset') return (
    <g><rect width="200" height="200" rx="28" fill={v('coral')} /><circle cx="100" cy="128" r="62" fill={v('sunny')} />
      <path d="M0 150q50-16 100 0t100 0v22q0 28-28 28H28q-28 0-28-28z" fill={v('grape')} />
      <path d="M0 176q50-12 100 0t100 0v0q-4 24-28 24H28q-24 0-28-24z" fill={v('grape-strong')} /></g>
  )
  if (id === 'rainbow') return (
    <g fill="none" strokeWidth="11">{['coral', 'sunny', 'leaf', 'sky', 'grape'].map((c, i) => <path key={c} d={`M${8 + i * 12} 130a${92 - i * 12} ${92 - i * 12} 0 0 1 ${184 - i * 24} 0`} stroke={v(c)} />)}</g>
  )
  return null
}

function Hat({ id }: { id?: string }) {
  if (id === 'party_hat') return (
    <g><path d="M100 8l26 50H74z" fill={v('grape-strong')} /><path d="M88 31l24 0 7 13H81z" fill={v('sunny')} /><circle cx="100" cy="9" r="7" fill={v('lagoon')} /></g>
  )
  if (id === 'crown_flowers') return (
    <g>{[[62, 62], [80, 52], [100, 48], [120, 52], [138, 62]].map(([x, y], i) => (
      <g key={x}><circle cx={x} cy={y} r="9" fill={v(['sunny', 'coral', 'sky', 'coral', 'sunny'][i])} /><circle cx={x} cy={y} r="3.5" fill={v('surface')} /></g>
    ))}</g>
  )
  if (id === 'wizard_hat') return (
    <g><path d="M104 2L134 56H66z" fill={v('sky-strong')} /><ellipse cx="100" cy="56" rx="46" ry="8" fill={v('sky-strong')} />
      <polygon points={star(98, 34, 8)} fill={v('sunny')} /><polygon points={star(112, 47, 5)} fill={v('sunny')} /></g>
  )
  if (id === 'pirate_hat') return (
    <g><path d="M52 58q8-40 48-40t48 40q-48-16-96 0z" fill={v('ink')} stroke={v('line')} strokeWidth="2" />
      <circle cx="100" cy="36" r="8" fill={v('surface')} /><path d="M89 47l22 8M111 47l-22 8" stroke={v('surface')} strokeWidth="4" strokeLinecap="round" /></g>
  )
  if (id === 'beanie') return (
    <g><path d="M58 60q2-44 42-44t42 44q-42-14-84 0z" fill={v('lagoon-strong')} /><path d="M56 62q44-16 88 0l-2 10q-42-14-84 0z" fill={v('sunny')} /><circle cx="100" cy="14" r="10" fill={v('sunny')} /></g>
  )
  if (id === 'headphones') return (
    <g><path d="M38 96V84q0-50 62-50t62 50v12" fill="none" stroke={v('ink')} strokeWidth="9" />
      <rect x="28" y="82" width="22" height="36" rx="10" fill={v('grape-strong')} /><rect x="150" y="82" width="22" height="36" rx="10" fill={v('grape-strong')} /></g>
  )
  return null
}

function Face({ id }: { id?: string }) {
  if (id === 'round_glasses') return (
    <g fill="none" stroke={v('ink')} strokeWidth="4"><circle cx="75" cy="92" r="17" /><circle cx="125" cy="92" r="17" /><path d="M92 92q8-6 16 0" /></g>
  )
  if (id === 'star_glasses') return (
    <g fill="none" stroke={v('grape-strong')} strokeWidth="4" strokeLinejoin="round"><polygon points={star(75, 93, 22)} /><polygon points={star(125, 93, 22)} /><path d="M92 92q8-6 16 0" /></g>
  )
  if (id === 'snorkel') return (
    <g fill="none" strokeLinecap="round"><rect x="54" y="74" width="92" height="36" rx="16" stroke={v('lagoon-strong')} strokeWidth="6" />
      <path d="M150 112q22 0 20-30V42" stroke={v('sunny')} strokeWidth="9" /></g>
  )
  if (id === 'heart_glasses') return (
    <g fill="none" stroke={v('error-strong')} strokeWidth="4" strokeLinejoin="round">
      {[75, 125].map((x) => <path key={x} d={`M${x} 108c-14-8-22-17-22-26a11 11 0 0 1 22-5a11 11 0 0 1 22 5c0 9-8 18-22 26z`} />)}<path d="M96 88q4-4 8 0" /></g>
  )
  return null
}

function Neck({ id }: { id?: string }) {
  if (id === 'bow_tie') return <g fill={v('error-strong')}><path d="M100 146l-24-12v24zM100 146l24-12v24z" /><circle cx="100" cy="146" r="6" /></g>
  if (id === 'scarf') return (
    <g fill={v('lagoon-strong')}><path d="M54 134q46 22 92 0l4 14q-50 26-100 0z" /><rect x="118" y="150" width="18" height="34" rx="6" /></g>
  )
  if (id === 'medal') return (
    <g><path d="M84 138l16 22 16-22" fill="none" stroke={v('sky-strong')} strokeWidth="7" /><circle cx="100" cy="164" r="13" fill={v('sunny')} stroke={v('ink')} strokeWidth="2" />
      <polygon points={star(100, 164, 7)} fill={v('ink')} /></g>
  )
  if (id === 'necklace') return (
    <g><path d="M60 138q40 34 80 0" fill="none" stroke={v('line')} strokeWidth="3" />
      {[[66, 142, 'sunny'], [80, 151, 'coral'], [100, 156, 'sky'], [120, 151, 'coral'], [134, 142, 'sunny']].map(([x, y, c]) => <circle key={x} cx={x} cy={y} r="8" fill={v(String(c))} />)}</g>
  )
  return null
}

export function Axolotl({ color = 'pink', outfit = {}, pose = 'idle', size = 96, still = false, label, className = '' }: {
  color?: string; outfit?: Outfit; pose?: Pose; size?: number; still?: boolean; label?: string; className?: string
}) {
  const [body, gill] = (COLORS[color] ?? COLORS.pink).map(v)
  const gills = (flip: boolean) => (
    <g transform={flip ? 'translate(200 0) scale(-1 1)' : undefined} stroke={gill} strokeLinecap="round" fill="none">
      <path d="M50 74Q30 62 24 42M46 92Q24 90 10 80M50 110Q32 118 20 134" strokeWidth="9" />
      <path d="M32 56l-12 0M32 56l2-14M24 86l-11 8M24 86l-3-14M32 120l-13-2M32 120l-2 14" strokeWidth="5" />
    </g>
  )
  return (
    <span className={`relative inline-block shrink-0 ${still ? '' : MOTION[pose]} ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={label ?? `${brand.mascotName} the ${brand.mascotSpecies}`}>
        <Background id={outfit.background} />
        <path d="M128 164q44 20 58-14q6 38-32 46q-30 4-40-12z" fill={body} stroke={gill} strokeWidth="3" />
        <ellipse cx="100" cy="158" rx="40" ry="36" fill={body} />
        <ellipse cx="100" cy="166" rx="24" ry="24" fill={v('surface')} opacity="0.55" />
        <ellipse cx="68" cy="180" rx="13" ry="9" fill={body} stroke={gill} strokeWidth="3" />
        <ellipse cx="132" cy="180" rx="13" ry="9" fill={body} stroke={gill} strokeWidth="3" />
        {gills(false)}{gills(true)}
        <ellipse cx="100" cy="98" rx="62" ry="48" fill={body} />
        {pose === 'sleeping' ? (
          <path d="M65 93q10 9 20 0M115 93q10 9 20 0" fill="none" stroke={v('ink')} strokeWidth="5" strokeLinecap="round" />
        ) : (
          <g><circle cx="75" cy="92" r="10" fill={v('ink')} /><circle cx="125" cy="92" r="10" fill={v('ink')} />
            <circle cx="78" cy="88" r="3.5" fill={v('surface')} /><circle cx="128" cy="88" r="3.5" fill={v('surface')} /></g>
        )}
        <ellipse cx="61" cy="112" rx="10" ry="6" fill={gill} opacity="0.45" /><ellipse cx="139" cy="112" rx="10" ry="6" fill={gill} opacity="0.45" />
        {pose === 'celebrating'
          ? <path d="M82 112q18 30 36 0z" fill={v('ink')} />
          : <path d="M84 114q16 14 32 0" fill="none" stroke={v('ink')} strokeWidth="5" strokeLinecap="round" />}
        <Neck id={outfit.neck} /><Face id={outfit.face} /><Hat id={outfit.hat} />
        {pose === 'sleeping' && <text x="164" y="48" fontSize="30" fontWeight="700" fill="currentColor">z</text>}
      </svg>
    </span>
  )
}
