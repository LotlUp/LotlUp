import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { call, freshDb, newUser, one } from './harness'

let db: PGlite
beforeAll(async () => { db = await freshDb() }, 60_000)

async function kid() {
  const uid = await newUser(db)
  await call(db, uid, 'setup_account', { p_kind: 'parent', p_timezone: 'America/Los_Angeles' })
  const learner = await call<string>(db, uid, 'create_learner_profile', { p_adj: 1, p_animal: 2, p_grade: 4, p_pin: [1, 2, 3] })
  return { uid, learner }
}
type Ev = { code: string; cadence: string; starts: string; ends: string; goal: number; coins: number; joined: boolean; claimed: boolean; have: number; team: number | null }
const events = (k: { uid: string; learner: string }) => call<{ events: Ev[]; badges: { code: string }[] }>(db, k.uid, 'get_events', { p_learner: k.learner })

/** Gives the learner plenty of every kind of activity on the last `n` days of an event. */
const practise = (learner: string, from: string, n: number) =>
  db.query(`insert into app.days (learner_id, day, xp, lessons, correct, reviewed)
    select $1, d::date, 500, 12, 100, 40 from generate_series($2::date, $2::date + ($3::int - 1), '1 day') d
    on conflict (learner_id, day) do update set xp = 500, lessons = 12, correct = 100, reviewed = 40`, [learner, from, n])
const coins = async (learner: string) => (await one<{ coins: number }>(db, 'select coins from app.learners where id = $1', [learner])).coins

describe('the calendar', () => {
  const on = async (day: string) => (await db.query<{ code: string; starts: string; ends: string }>(
    'select code, starts::text, ends::text from app.events_on($1) order by code', [day])).rows

  it('always has a weekly and a team event, adds a weekend one on weekends, and never runs out', async () => {
    for (let i = 0; i < 800; i += 3) {
      const day = new Date(Date.UTC(2026, 0, 5 + i)).toISOString().slice(0, 10)
      const rows = await on(day)
      const kinds = await Promise.all(rows.map(async (r) => (await one<{ cadence: string }>(db, 'select cadence from app.events where code = $1', [r.code])).cadence))
      expect(kinds.filter((k) => k === 'week'), day).toHaveLength(1)
      expect(kinds.filter((k) => k === 'month'), day).toHaveLength(1)
      expect(kinds.filter((k) => k === 'weekend'), day).toHaveLength([0, 6].includes(new Date(day).getUTCDay()) ? 1 : 0)
      for (const r of rows) expect(r.starts <= day && day <= r.ends, `${r.code} ${day}`).toBe(true)
    }
  })
  it('runs a season across New Year under one start date', async () => {
    const dec = (await on('2026-12-31')).find((r) => r.code === 'winter_lights')!
    const jan = (await on('2027-01-02')).find((r) => r.code === 'winter_lights')!
    expect(jan).toEqual(dec)
    expect(dec).toMatchObject({ starts: '2026-12-10', ends: '2027-01-09' })
  })
})

describe('joining and collecting', () => {
  it('pays once, only after joining and reaching the goal', async () => {
    const k = await kid()
    const before = (await events(k)).events
    const week = before.find((e) => e.cadence === 'week')!
    expect(week).toMatchObject({ joined: false, claimed: false, have: 0 })
    const claim = () => call(db, k.uid, 'claim_event', { p_learner: k.learner, p_code: week.code, p_starts: week.starts })
    await practise(k.learner, week.starts, 7)
    await expect(claim()).rejects.toThrow(/nothing/) // not joined
    await db.query('delete from app.days where learner_id = $1', [k.learner])
    await call(db, k.uid, 'join_event', { p_learner: k.learner, p_code: week.code })
    await call(db, k.uid, 'join_event', { p_learner: k.learner, p_code: week.code }) // tapping twice is fine
    await expect(claim()).rejects.toThrow(/nothing/) // goal not reached
    await practise(k.learner, week.starts, 7)
    const had = await coins(k.learner)
    await claim()
    expect(await coins(k.learner)).toBe(had + week.coins)
    await expect(claim()).rejects.toThrow(/nothing/)
    const after = await events(k)
    expect(after.events.find((e) => e.code === week.code)).toMatchObject({ joined: true, claimed: true })
    expect(after.badges.map((b) => b.code)).toEqual([week.code])
  })
  it('refuses events that are not on, and closes a prize three days after the end', async () => {
    const k = await kid()
    await expect(call(db, k.uid, 'join_event', { p_learner: k.learner, p_code: 'nope' })).rejects.toThrow(/isn’t running/)
    const today = (await call<{ today: string }>(db, k.uid, 'get_events', { p_learner: k.learner })).today
    const join = (ago: number) => db.query(`insert into app.event_joins (learner_id, code, starts, ends) values ($1, 'word_hunt', $2::date - $3::int - 6, $2::date - $3::int)`, [k.learner, today, ago])
    await join(2)
    await join(9)
    await db.query(`insert into app.days (learner_id, day, correct) select $1, d::date, 100 from generate_series($2::date - 15, $2::date - 2, '1 day') d`, [k.learner, today])
    const ended = (await events(k)).events.filter((e) => e.code === 'word_hunt' && e.ends < today)
    expect(ended).toHaveLength(1)
    await call(db, k.uid, 'claim_event', { p_learner: k.learner, p_code: 'word_hunt', p_starts: ended[0].starts })
    const old = await one<{ starts: string }>(db, `select starts::text from app.event_joins where learner_id = $1 and claimed_at is null`, [k.learner])
    await expect(call(db, k.uid, 'claim_event', { p_learner: k.learner, p_code: 'word_hunt', p_starts: old.starts })).rejects.toThrow(/nothing/)
  })
  it('adds up the team total across families without naming anyone, and deletes sign-ups with the profile', async () => {
    const a = await kid(), b = await kid()
    const team = async (k: typeof a) => (await events(k)).events.find((e) => e.code === 'team_reef')!
    const start = (await team(a)).starts
    for (const k of [a, b]) await call(db, k.uid, 'join_event', { p_learner: k.learner, p_code: 'team_reef' })
    await practise(a.learner, start, 1)
    await practise(b.learner, start, 2)
    expect(await team(a)).toMatchObject({ have: 100, team: 300 })
    const mine = await call<any>(db, a.uid, 'export_my_data')
    expect(mine.profiles[0].events.map((e: any) => e.code)).toEqual(['team_reef'])
    await call(db, b.uid, 'delete_learner', { p_learner: b.learner })
    expect((await team(a)).team).toBe(100)
  })
})
