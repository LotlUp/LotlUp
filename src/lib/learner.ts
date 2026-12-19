'use client'
// Which learner profile this tab is playing as, and the shapes the database returns.
export type Outfit = Partial<Record<'hat' | 'face' | 'neck' | 'background', string>>
export type Learner = {
  id: string; adj: number; animal: number; grade: number; level: number; color: string; outfit: Outfit
  has_pin: boolean; placed: boolean; xp: number; streak: number; on_leaderboard: boolean
}
export type Account = { kind: 'self' | 'parent' | 'teacher'; learners: Learner[] }
export type Home = {
  adj: number; animal: number; grade: number; level: number; unit: number; placed: boolean; xp: number; coins: number; freezes: number
  longest_streak: number; streak: number; done_today: boolean; xp_today: number; due: number; mastered: number; seen: number
  units: { unit: number; words: number; mastered: number; seen: number }[]
  quests: { code: string; goal: number; coins: number; have: number; claimed: boolean }[]
}
export type Question = { t: string; prompt: string; say: string; choices: string[] }
export type Lesson = { id: string; kind: 'lesson' | 'review' | 'placement'; pos: number; total: number; length: number; correct: number; done: boolean; question: Question | null }
export type Reply = {
  correct: boolean; answer: number; lesson: Lesson
  word: { word: string; emoji: string | null; definition: string; sentence: string } | null
  summary: { xp: number; coins: number; correct: number; wrong: number; streak: number; freeze_used: boolean; unit_up: boolean; level_up: boolean; placed: boolean; level: number } | null
}

const KEY = 'learner'
export const activeLearner = () => { try { return sessionStorage.getItem(KEY) } catch { return null } }
export const setActiveLearner = (id: string | null) => {
  try { if (id) sessionStorage.setItem(KEY, id); else sessionStorage.removeItem(KEY) } catch {}
}

/** The sign-up choice, held until the email is verified. */
export type Pending = { kind: Account['kind']; year?: number; month?: number }
export const savePending = (p: Pending) => { try { localStorage.setItem('pending-account', JSON.stringify(p)) } catch {} }
export const pendingAccount = (): Pending | null => { try { return JSON.parse(localStorage.getItem('pending-account') ?? 'null') } catch { return null } }
export const clearPending = () => { try { localStorage.removeItem('pending-account') } catch {} }

/** Whole months from a birth month to now. 13 starts the month after the birthday month (the day isn't asked). */
export const ageInMonths = (year: number, month: number, now = new Date()) => (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month)
export const isTeenOrOlder = (year: number, month: number, now = new Date()) => ageInMonths(year, month, now) > 13 * 12
export const isAdult = (year: number, month: number, now = new Date()) => ageInMonths(year, month, now) > 18 * 12

export type GameEvent = {
  code: string; cadence: 'week' | 'weekend' | 'month' | 'season'; starts: string; ends: string; emoji: string; title: string; blurb: string
  metric: 'days' | 'lessons' | 'correct' | 'reviewed' | 'xp'; goal: number; coins: number
  joined: boolean; claimed: boolean; have: number; team_goal: number | null; team: number | null
}
export type Events = { today: string; events: GameEvent[]; badges: { code: string; emoji: string; title: string; starts: string }[] }
