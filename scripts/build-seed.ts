// Builds SQL from content/words/*.txt. Only files marked approved (with a reviewer and date) go into
// supabase/seed.sql, the file that is loaded into a real database. `--drafts` also writes supabase/seed.dev.sql
// with everything, for local testing only.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

export type Word = {
  id: string; grade: number; unit: number; word: string; emoji: string | null; definition: string; sentence: string
  synonym: string | null; antonym: string | null; sounds: string[] | null; part: string | null; meaning: string | null; feel: string | null
  kind: 'noun' | 'verb' | 'adjective'
}
export type WordFile = { grade: number; approved: boolean; words: Word[] }

const root = new URL('../content/words/', import.meta.url)
const feels: Record<string, string> = { g: 'good', b: 'bad', n: 'neutral' }
const kinds = { n: 'noun', v: 'verb', a: 'adjective' } as const
// Read off the definition ("to …" is a verb, "a …" a noun, otherwise a describing word). A 10th column says so when
// that is wrong. Wrong answers are picked from the same kind, so grammar doesn't give the right one away.
const kindOf = (definition: string) => /^to /i.test(definition) ? 'verb' : /^(a|an|the) /i.test(definition) ? 'noun' : 'adjective'
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Words that sound the same: offering one as a wrong answer to "which word did you hear?" would be unfair.
const SAME_SOUND = `ball bawl|bare bear|be bee|beach beech|beat beet|blew blue|board bored|brake break|bury berry|cell sell|cent sent scent|
creak creek|days daze|dear deer|die dye|eight ate|feat feet|fir fur|flea flee|flour flower|for four fore|freeze frees|gait gate|grate great|
groan grown|hair hare|heal heel|hear here|heard herd|hole whole|hour our|idle idol|knead need|knight night|knot not|know no|
made maid|mail male|main mane|meat meet|miner minor|missed mist|new knew|none nun|oar or ore|one won|pail pale|pain pane|pair pear pare|
pause paws|peace piece|plain plane|pole poll|pray prey|rain reign rein|read reed|right write rite|road rode|root route|rose rows|sail sale|
sea see|seam seem|sew so sow|sight site cite|soar sore|sole soul|some sum|son sun|stair stare|steal steel|suite sweet|tail tale|tea tee|
there their|threw through|tide tied|to too two|toe tow|vain vein|waist waste|wait weight|way weigh|weak week|wear where|whale wail|
which witch|wood would|wring ring|wrap rap|chili chilly|chews choose|flex flecks|raise rays|billed build|brews bruise|guessed guest|
bread bred|air heir|allowed aloud|feet feat|in inn|peak peek|poor pour|principal principle|profit prophet|real reel|throne thrown|
wade weighed|warn worn|which witch`.replaceAll('\n', '').split('|').map((g) => g.split(' '))
const sameSound = (a: string, b: string) => SAME_SOUND.some((g) => g.includes(a.toLowerCase()) && g.includes(b.toLowerCase()))

const has = (text: string, word: string) => new RegExp(`\\b${escapeRe(word)}\\b`, 'i').test(text)

export function parse(text: string, name: string): WordFile {
  const meta = Object.fromEntries([...text.matchAll(/^# (\w+):[ \t]*(.*)$/gm)].map((m) => [m[1], m[2].trim()]))
  const grade = Number(meta.grade)
  const fail = (line: string, why: string) => { throw new Error(`${name}: ${why}: ${line}`) }
  if (!Number.isInteger(grade) || grade < 0 || grade > 12) fail('header', 'bad grade')
  if (!['draft', 'approved'].includes(meta.status) || !meta.source || !meta.license) fail('header', 'status, source and license are required')
  const approved = meta.status === 'approved'
  if (approved && (!meta.reviewed_by || !meta.reviewed_at)) fail('header', 'approved content needs reviewed_by and reviewed_at')

  const units = text.split('\n').filter((l) => !l.startsWith('#')).join('\n').split(/\n\s*\n/).map((u) => u.split('\n').filter(Boolean)).filter((u) => u.length)
  const words = units.flatMap((lines, i) => lines.map((line): Word => {
    const [word, emoji, definition, sentence, synonym, antonym, sounds, part, feel, kind] = line.split('|').map((f) => f.trim())
    if (line.split('|').length > 10) fail(line, 'too many columns')
    if (!word || !definition || !sentence) fail(line, 'word, definition and sentence are required')
    if (!has(sentence, word)) fail(line, 'the sentence must contain the word')
    if (has(definition, word)) fail(line, 'the definition must not contain the word')
    if (grade <= 1 && !emoji) fail(line, 'K–1 words need a picture')
    const soundList = sounds ? sounds.split(',') : null
    if (grade <= 3 && soundList?.length !== 3) fail(line, 'K–3 words need three sound-alikes')
    if (soundList?.some((s) => s.toLowerCase() === word.toLowerCase())) fail(line, 'a sound-alike repeats the word')
    const [affix, meaning] = part ? part.split('=') : []
    if (part && (!affix || !meaning)) fail(line, 'word parts look like part=meaning')
    if (part && !word.toLowerCase().includes(affix.replaceAll('-', '').toLowerCase())) fail(line, 'the word part must be spelled inside the word')
    if (soundList && new Set(soundList.map((x) => x.toLowerCase())).size !== soundList.length) fail(line, 'sound-alikes must differ from each other')
    if (soundList?.some((x) => sameSound(x, word))) fail(line, 'a sound-alike sounds exactly like the word')
    for (const other of [synonym, antonym]) if (other && other.toLowerCase() === word.toLowerCase()) fail(line, 'a synonym or antonym repeats the word')
    if (synonym && synonym === antonym) fail(line, 'synonym and antonym are the same')
    if (feel && !feels[feel]) fail(line, 'feel is g, b or n')
    if (kind && !(kind in kinds)) fail(line, 'the word kind is n, v or a')
    return { id: `g${grade}-${word.toLowerCase()}`, grade, unit: i + 1, word, emoji: emoji || null, definition, sentence,
      synonym: synonym || null, antonym: antonym || null, sounds: soundList, part: affix || null, meaning: meaning || null, feel: feels[feel] ?? null,
      kind: kind ? kinds[kind as keyof typeof kinds] : kindOf(definition) }
  }))
  units.forEach((u, i) => { if (u.length !== 10) fail(`unit ${i + 1}`, `a unit has 10 words, not ${u.length}`) })
  const emojis = words.map((w) => w.emoji).filter(Boolean)
  if (grade <= 3 && new Set(emojis).size !== emojis.length) fail('file', 'each K–3 picture must be used once per grade')
  const definitions = words.map((w) => w.definition.toLowerCase())
  const twice = definitions.find((d, i) => definitions.indexOf(d) !== i)
  if (twice) fail(twice, 'two words in a grade share a definition')
  return { grade, approved, words }
}

export function load(): WordFile[] {
  const files = readdirSync(root).filter((f) => f.endsWith('.txt')).sort().map((f) => parse(readFileSync(new URL(f, root), 'utf8'), f))
  const seen = new Set<string>()
  for (const w of files.flatMap((f) => f.words)) {
    if (seen.has(w.word.toLowerCase())) throw new Error(`"${w.word}" appears twice`)
    seen.add(w.word.toLowerCase())
  }
  return files
}

const q = (v: string | null) => (v === null ? 'null' : `'${v.replaceAll("'", "''")}'`)
const cols = ['id', 'grade', 'unit', 'word', 'emoji', 'definition', 'sentence', 'synonym', 'antonym', 'sounds_like', 'part', 'part_meaning', 'feel', 'word_kind']

export function toSql(words: Word[]) {
  if (!words.length) return '-- No approved words yet. Review the files in content/words, then mark them approved.\n'
  const rows = words.map((w) => `(${[q(w.id), w.grade, w.unit, q(w.word), q(w.emoji), q(w.definition), q(w.sentence), q(w.synonym), q(w.antonym),
    w.sounds ? `array[${w.sounds.map(q).join(',')}]` : 'null', q(w.part), q(w.meaning), q(w.feel), q(w.kind)].join(', ')})`)
  return `insert into app.words (${cols.join(', ')}) values\n${rows.join(',\n')}\non conflict (id) do update set\n  ${cols.slice(1).map((c) => `${c} = excluded.${c}`).join(', ')};\n`
}

if (process.argv[1]?.endsWith('build-seed.ts')) {
  const files = load()
  const approved = files.filter((f) => f.approved).flatMap((f) => f.words)
  writeFileSync(new URL('../supabase/seed.sql', import.meta.url), toSql(approved))
  const all = files.flatMap((f) => f.words)
  if (process.argv.includes('--drafts')) writeFileSync(new URL('../supabase/seed.dev.sql', import.meta.url), toSql(all))
  console.log(`${approved.length} approved of ${all.length} words written to supabase/seed.sql`)
}
