'use client'
import { Loading } from '@/components/Loading'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Axolotl } from '@/components/Axolotl'
import { Celebrate } from '@/components/Celebrate'
import { useLearner } from '@/components/Learner'
import { Alert, Button, Check, LoadError, ProgressBar, Screen, XIcon, linkButton, Coin } from '@/components/ui'
import type { Lesson, Reply } from '@/lib/learner'
import { play } from '@/lib/sounds'
import { soundOn, speak } from '@/lib/speak'
import { rpc } from '@/lib/supabase'

const emojiOnly = (s: string) => /^[^A-Za-z0-9]+$/.test(s)

// Starting a lesson deletes the child's previous unfinished one, and dev mode runs effects twice: two "start" calls
// that arrive out of order leave a deleted lesson on screen. So calls made while one is in flight share it.
const starting = new Map<string, Promise<Lesson>>()
function startLesson(learner: string, mode: string | null) {
  const key = `${learner}:${mode}`
  let request = starting.get(key)
  if (!request) {
    request = (mode === 'placement' ? rpc<Lesson>('start_placement', { p_learner: learner }) : rpc<Lesson>('start_lesson', { p_learner: learner, p_review: mode === 'review' }))
      .finally(() => starting.delete(key))
    starting.set(key, request)
  }
  return request
}
const NO_XP_TODAY = 'You already got XP for these words today. Come back tomorrow for more!'

function Play() {
  const { id, home, look, refresh } = useLearner()
  const mode = useSearchParams().get('mode')
  const [lesson, setLesson] = useState<Lesson>()
  const [reply, setReply] = useState<Reply>()
  const [picked, setPicked] = useState<number>()
  const [error, setError] = useState('') // the lesson couldn't start
  const [notice, setNotice] = useState('') // an answer didn't get through
  const [moved, setMoved] = useState(false) // another lesson replaced this one (second tab or device)
  const [attempt, setAttempt] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const young = home.level <= 3

  // Next keeps hidden pages alive, so each visit starts a fresh lesson and leaving one forgets it.
  useEffect(() => {
    let live = true
    startLesson(id, mode).then((l) => { if (live) setLesson(l) }, (e) => { if (live) setError(e.message) })
    return () => {
      live = false
      setLesson(undefined)
      setReply(undefined)
      setPicked(undefined)
      setError('')
      setNotice('')
      setMoved(false)
    }
  }, [id, mode, attempt])

  const q = lesson?.question
  // A missed word comes back (after the lesson's own questions) with the same choices: move every one of them, so the
  // child has to read again instead of remembering the spot. order[shown position] = the server's choice number.
  const repeat = !!lesson && lesson.kind !== 'placement' && lesson.pos >= lesson.total
  const order = q ? q.choices.map((_, i) => (repeat ? (i + 1 + lesson.pos % (q.choices.length - 1)) % q.choices.length : i)) : []
  useEffect(() => {
    if (q && !reply && soundOn() && q.say) speak(q.say)
    if (q && !reply) heading.current?.focus()
  }, [q, reply])

  // Young learners hear how they did, and what the word means, without having to read it.
  const feedback = reply && `${reply.correct ? 'Yes!' : 'Not quite. You’ll see it again.'}${reply.word ? ` ${reply.word.word}: ${reply.word.definition}. ${reply.word.sentence}` : ''}`
  useEffect(() => {
    if (young && feedback && soundOn()) speak(feedback)
  }, [young, feedback])

  const noXpToday = !!reply?.summary && !reply.summary.placed && reply.summary.xp === 0 && reply.summary.correct > 0
  const finished = !!lesson?.done
  useEffect(() => {
    if (young && finished && noXpToday && soundOn()) speak(NO_XP_TODAY)
  }, [young, finished, noXpToday])

  // Laptop keyboards: 1 to 4 pick an answer. (Enter continues, because that button takes focus.)
  useEffect(() => {
    if (!q || reply) return
    const press = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1
      // Pages stay alive when hidden, so only listen while this lesson is the one on screen.
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !heading.current?.checkVisibility()) return
      if (Number.isInteger(i) && i >= 0 && i < q.choices.length) void answer(order[i])
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  })

  async function answer(choice: number) {
    if (!lesson || picked !== undefined) return
    setPicked(choice)
    setNotice('')
    try {
      const r = await rpc<Reply>('submit_answer', { p_learner: id, p_lesson: lesson.id, p_pos: lesson.pos, p_choice: choice })
      // The starting check never says right or wrong: it just moves on.
      if (lesson.kind === 'placement' && !r.summary) { setPicked(undefined); setLesson(r.lesson) } else setReply(r)
      if (lesson.kind !== 'placement') play(r.correct ? 'right' : 'wrong')
      if (r.summary) void refresh()
    } catch (e) {
      let message = (e as Error).message
      // The answer arrived but the reply was lost, or this check is open twice: carry on from where the server is.
      if (/already answered/.test(message)) {
        try {
          const now = await rpc<Lesson>('get_lesson', { p_learner: id, p_lesson: lesson.id })
          if (now.question) { setLesson(now); setPicked(undefined); return }
          message = 'lesson not found'
        } catch (again) { message = (again as Error).message }
      }
      if (/lesson not found/.test(message)) setMoved(true)
      else setNotice(message)
      setPicked(undefined)
    }
  }
  function next() {
    setLesson(reply!.lesson)
    setReply(undefined)
    setPicked(undefined)
  }

  const back = <Link href="/learn" className={`${linkButton} border-2 border-border bg-surface`}>Back</Link>
  if (error) return (
    <Screen className="space-y-4">
      <LoadError title="Couldn’t start" message={error} onRetry={() => setAttempt(attempt + 1)} />
      {back}
    </Screen>
  )
  if (moved) return (
    <Screen className="flex flex-col items-center justify-center gap-4 text-center">
      <Axolotl size={180} color={look.color} outfit={look.outfit} pose="encouraging" />
      <h1 className="text-3xl font-extrabold">This lesson swam away</h1>
      <p role="status">A new one was started somewhere else. Your answers so far are saved.</p>
      <Button className="w-full" autoFocus onClick={() => setAttempt(attempt + 1)}>Start again</Button>
      {back}
    </Screen>
  )
  if (!lesson) return <Screen className="flex flex-col"><Loading label="Getting your words ready…" /></Screen>

  // Finished: the summary replaces the question once the last answer's feedback is dismissed.
  const summary = reply?.summary
  if (summary && (lesson.done || lesson.kind === 'placement')) return (
    <Screen className="flex flex-col items-center justify-center gap-4 text-center">
      <Celebrate />
      <Axolotl size={180} color={look.color} outfit={look.outfit} pose="celebrating" />
      <h1 className="text-3xl font-bold">{summary.placed ? 'All set!' : summary.level_up ? 'Level up!' : summary.unit_up ? 'New unit unlocked!' : 'Lesson complete!'}</h1>
      {noXpToday && <p className="font-semibold">{NO_XP_TODAY}</p>}
      {summary.placed ? <p>Your words are ready.</p> : (
        <ul className="grid w-full grid-cols-2 gap-3 font-semibold">
          {[['⭐', summary.xp, 'XP'], [<Coin key="coin" />, summary.coins, 'coins'], ['✅', `${summary.correct}/${summary.correct + summary.wrong}`, 'right'], ['🔥', summary.streak, summary.freeze_used ? 'day streak, saved by a freeze' : 'day streak']].map(([icon, value, name]) => (
            <li key={String(name)} className="animate-rise rounded-3xl bg-surface p-3 shadow-card">
              <span aria-hidden className="text-2xl">{icon}</span>
              <span className="block text-2xl font-extrabold">{value}</span>
              <span className="block text-sm text-text-muted">{name}</span>
            </li>
          ))}
        </ul>
      )}
      <Link href="/learn" className={`${linkButton} w-full bg-primary text-on-primary`}>Keep going</Link>
    </Screen>
  )
  if (!q) return <Screen><Link href="/learn" className={linkButton}>Back</Link></Screen>

  const pictures = q.choices.every(emojiOnly)
  const long = q.choices.some((c) => c.length > 18)
  const big = emojiOnly(q.prompt)

  return (
    <Screen className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Link href="/learn" aria-label="Leave the lesson" className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-border bg-surface"><XIcon className="size-4" /></Link>
        <ProgressBar value={lesson.pos + (reply ? 1 : 0)} max={lesson.kind === 'placement' ? lesson.total : lesson.length} label="Lesson progress" />
      </div>
      <div className="flex items-start gap-3">
        <h1 ref={heading} tabIndex={-1} className={`flex-1 whitespace-pre-line font-word font-bold focus-visible:outline-none ${big ? 'text-center text-8xl' : 'text-2xl'}`}>{q.prompt}</h1>
        {q.say && <button onClick={() => speak(q.say)} aria-label="Hear the question" className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-border bg-surface text-2xl">🔊</button>}
      </div>
      {notice && <Alert title="That answer didn’t send">{notice} Tap your answer again.</Alert>}
      <ul className={`grid gap-3 ${long ? 'grid-cols-1' : 'grid-cols-2'}`}>
        {order.map((n, i) => {
          const c = q.choices[n]
          const right = reply && n === reply.answer, wrong = reply && n === picked && !right
          return (
            <li key={`${lesson.pos}-${i}`} className="relative">
              <button onClick={() => answer(n)} disabled={picked !== undefined}
                aria-label={pictures ? `Picture ${i + 1}: ${c}` : undefined}
                className={`flex w-full items-center justify-center gap-2 rounded-3xl border-4 bg-surface p-4 shadow-card transition-transform enabled:hover:-translate-y-0.5 enabled:active:scale-[0.97] font-word font-bold ${pictures ? 'min-h-32 text-6xl' : 'min-h-20 text-xl'} ${
                  right ? 'border-success' : wrong ? 'border-danger' : 'border-border/30'}`}>
                {right && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-success text-on-success"><Check className="size-4" /><span className="sr-only">Correct answer:</span></span>}
                {!reply && <kbd aria-hidden className="absolute left-2 top-2 hidden rounded border-2 border-border px-1.5 text-xs font-bold text-text-muted [@media(hover:hover)]:block">{i + 1}</kbd>}
                {wrong && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-danger text-on-danger"><XIcon className="size-4" /><span className="sr-only">Your answer, not right:</span></span>}
                <span>{c}</span>
              </button>
              {young && !pictures && <button onClick={() => speak(c)} aria-label={`Hear ${c}`} className="absolute right-1 top-1 grid size-9 place-items-center rounded-full text-lg">🔊</button>}
            </li>
          )
        })}
      </ul>
      <div aria-live="polite" className="mt-auto">
        {reply && (
          <div className="animate-rise space-y-3 rounded-3xl border-2 border-border/30 bg-surface p-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xl font-bold">{reply.correct ? 'Yes! 🎉' : 'Not quite. You’ll see it again.'}</p>
              <button onClick={() => speak(feedback!)} aria-label="Hear the answer" className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-border text-xl">🔊</button>
            </div>
            {reply.word && (
              <p><b className="font-word text-lg">{reply.word.emoji} {reply.word.word}</b>: {reply.word.definition}<br /><span className="text-text-muted">{reply.word.sentence}</span></p>
            )}
            <Button variant={reply.correct ? 'success' : 'primary'} className="w-full" autoFocus onClick={reply.summary ? () => { play('win'); setLesson(reply.lesson) } : next}>
              {reply.summary ? 'See results' : 'Continue'}
            </Button>
          </div>
        )}
      </div>
    </Screen>
  )
}

export default function LessonPage() {
  return <Suspense><Play /></Suspense>
}
