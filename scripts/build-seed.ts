// Builds SQL from content/words/*.txt. Only files marked approved (with a reviewer and date) go into
// supabase/seed.sql, the file that is loaded into a real database. `--drafts` also writes supabase/seed.dev.sql
// with everything, for local testing only.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

export type Word = {
  id: string; grade: number; unit: number; word: string; emoji: string | null; definition: string; sentence: string
  synonym: string | null; antonym: string | null; sounds: string[] | null; part: string | null; meaning: string | null; feel: string | null
}
export type WordFile = { grade: number; approved: boolean; words: Word[] }

const root = new URL('../content/words/', import.meta.url)
const feels: Record<string, string> = { g: 'good', b: 'bad', n: 'neutral' }
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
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
    const [word, emoji, definition, sentence, synonym, antonym, sounds, part, feel] = line.split('|').map((f) => f.trim())
    if (!word || !definition || !sentence) fail(line, 'word, definition and sentence are required')
    if (!has(sentence, word)) fail(line, 'the sentence must contain the word')
    if (has(definition, word)) fail(line, 'the definition must not contain the word')
    if (grade <= 1 && !emoji) fail(line, 'K–1 words need a picture')
    const soundList = sounds ? sounds.split(',') : null
    if (grade <= 3 && soundList?.length !== 3) fail(line, 'K–3 words need three sound-alikes')
    if (soundList?.some((s) => s.toLowerCase() === word.toLowerCase())) fail(line, 'a sound-alike repeats the word')
    const [affix, meaning] = part ? part.split('=') : []
    if (part && (!affix || !meaning)) fail(line, 'word parts look like part=meaning')
    if (feel && !feels[feel]) fail(line, 'feel is g, b or n')
    return { id: `g${grade}-${word.toLowerCase()}`, grade, unit: i + 1, word, emoji: emoji || null, definition, sentence,
      synonym: synonym || null, antonym: antonym || null, sounds: soundList, part: affix || null, meaning: meaning || null, feel: feels[feel] ?? null }
  }))
  const emojis = words.map((w) => w.emoji).filter(Boolean)
  if (grade <= 1 && new Set(emojis).size !== emojis.length) fail('file', 'each K–1 picture must be used once per grade')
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
const cols = ['id', 'grade', 'unit', 'word', 'emoji', 'definition', 'sentence', 'synonym', 'antonym', 'sounds_like', 'part', 'part_meaning', 'feel']

export function toSql(words: Word[]) {
  if (!words.length) return '-- No approved words yet. Review the files in content/words, then mark them approved.\n'
  const rows = words.map((w) => `(${[q(w.id), w.grade, w.unit, q(w.word), q(w.emoji), q(w.definition), q(w.sentence), q(w.synonym), q(w.antonym),
    w.sounds ? `array[${w.sounds.map(q).join(',')}]` : 'null', q(w.part), q(w.meaning), q(w.feel)].join(', ')})`)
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
