import type { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { call, freshDb, newUser, one } from './harness'

let db: PGlite
beforeAll(async () => { db = await freshDb() }, 60_000)

async function parent(grade = 4) {
  const uid = await newUser(db)
  await call(db, uid, 'setup_account', { p_kind: 'parent', p_timezone: 'America/Los_Angeles' })
  const learner = await call<string>(db, uid, 'create_learner_profile', { p_adj: 1, p_animal: 2, p_grade: grade, p_pin: [1, 2, 3] })
  return { uid, learner }
}

const answerOf = async (lesson: string, pos: number) =>
  (await one<{ a: number }>(db, `select (queue -> ${pos} ->> 'a')::int as a from app.lessons where id = $1`, [lesson])).a

/** Plays a lesson or placement to the end, answering right or wrong. Returns the final reply. */
async function play(uid: string, learner: string, lesson: any, right: (pos: number) => boolean = () => true) {
  let view = lesson, last: any
  while (!view.done) {
    const a = await answerOf(view.id, view.pos)
    const choice = right(view.pos) ? a : (a + 1) % view.question.choices.length
    last = await call(db, uid, 'submit_answer', { p_learner: learner, p_lesson: view.id, p_pos: view.pos, p_choice: choice })
    view = last.lesson
  }
  return last
}

/** A learner who has finished the starting check (skipped directly). */
async function placed(grade = 4) {
  const p = await parent(grade)
  await db.query('update app.learners set placed = true where id = $1', [p.learner])
  return p
}

describe('access', () => {
  it('lets signed-out visitors run nothing', async () => {
    const open = await db.query<{ fn: string }>(`select p.oid::regprocedure::text as fn from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname in ('public', 'app') and has_function_privilege('anon', p.oid, 'execute') and has_schema_privilege('anon', n.oid, 'usage')`)
    expect(open.rows).toEqual([])
  })
  it('gives signed-in users no direct table access and RLS is on everywhere', async () => {
    expect((await db.query(`select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('app', 'public') and c.relkind = 'r' and not c.relrowsecurity`)).rows).toEqual([])
    const uid = await newUser(db)
    await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid])
    await db.exec('set role authenticated')
    await expect(db.query('select * from app.words')).rejects.toThrow(/permission denied/)
    await db.exec('reset role')
  })
  it('pins the search path of every definer function', async () => {
    const loose = await db.query(`select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname in ('public', 'app') and p.prosecdef and not coalesce('search_path=""' = any (p.proconfig), false)`)
    expect(loose.rows).toEqual([])
  })
  it('refuses another family’s profile in every function that takes one', async () => {
    const a = await placed(), b = await parent()
    const fns = await db.query<{ name: string; args: string[]; types: string[] }>(`select p.proname as name, p.proargnames as args,
        array(select format_type(t, null) from unnest(p.proargtypes) with ordinality u(t, i) order by i) as types
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and 'p_learner' = any (p.proargnames)`)
    expect(fns.rows.length).toBeGreaterThan(12)
    const some: Record<string, unknown> = { uuid: crypto.randomUUID(), text: 'x', integer: 0, boolean: false, 'integer[]': [0, 0, 0] }
    for (const f of fns.rows) {
      // manage_class is a teacher's call about their own class, checked below.
      if (f.name === 'manage_class') continue
      const args = Object.fromEntries(f.args.map((n, i) => [n, n === 'p_learner' ? a.learner : some[f.types[i]]]))
      await expect(call(db, b.uid, f.name, args), f.name).rejects.toThrow(/profile not found/)
    }
  })
  it('keeps one teacher out of another’s class', async () => {
    const make = async () => {
      const uid = await newUser(db)
      await call(db, uid, 'setup_account', { p_kind: 'teacher' })
      return uid
    }
    const owner = await make(), other = await make()
    const id = await call<string>(db, owner, 'create_class', { p_grade: 2, p_name: 1 })
    for (const action of ['delete', 'new_code', 'remove'])
      await expect(call(db, other, 'manage_class', { p_class: id, p_action: action, p_learner: null }), action).rejects.toThrow()
    expect(await call(db, other, 'list_classes')).toEqual([])
  })
  it('keeps one family out of another', async () => {
    const a = await placed(), b = await placed()
    for (const fn of ['get_home', 'start_lesson', 'get_words', 'get_shop', 'get_league', 'delete_learner'])
      await expect(call(db, b.uid, fn, { p_learner: a.learner }), fn).rejects.toThrow(/profile not found/)
    const lesson = await call(db, a.uid, 'start_lesson', { p_learner: a.learner })
    await expect(call(db, b.uid, 'submit_answer', { p_learner: b.learner, p_lesson: lesson.id, p_pos: 0, p_choice: 0 })).rejects.toThrow(/lesson not found/)
  })
})

describe('accounts', () => {
  it('turns under-13s away from self sign-up and stores nothing', async () => {
    const uid = await newUser(db)
    const year = new Date().getUTCFullYear() - 10
    await expect(call(db, uid, 'setup_account', { p_kind: 'self', p_birth_year: year, p_birth_month: 1 })).rejects.toThrow(/grown-up/)
    expect((await one(db, 'select count(*)::int as n from app.accounts where id = $1', [uid])).n).toBe(0)
    const ok = await call(db, uid, 'setup_account', { p_kind: 'self', p_birth_year: year - 8, p_birth_month: 1 })
    expect(ok.kind).toBe('self')
    await call(db, uid, 'create_learner_profile', { p_adj: 0, p_animal: 0, p_grade: 9 })
    await expect(call(db, uid, 'create_learner_profile', { p_adj: 0, p_animal: 1, p_grade: 9 })).rejects.toThrow(/no more/)
  })
  it('requires a picture PIN for child profiles and locks after five wrong tries', async () => {
    const { uid, learner } = await parent()
    await expect(call(db, uid, 'create_learner_profile', { p_adj: 1, p_animal: 1, p_grade: 1 })).rejects.toThrow(/three pictures/)
    for (let i = 0; i < 5; i++) expect((await call(db, uid, 'check_pin', { p_learner: learner, p_pin: [0, 0, 0] })).ok).toBe(false)
    const locked = await call(db, uid, 'check_pin', { p_learner: learner, p_pin: [1, 2, 3] })
    expect(locked.ok).toBe(false)
    expect(locked.wait_seconds).toBeGreaterThan(200)
    await db.query('update app.learners set pin_locked_until = null where id = $1', [learner])
    expect((await call(db, uid, 'check_pin', { p_learner: learner, p_pin: [1, 2, 3] })).ok).toBe(true)
  })
  it('keeps child profiles off leaderboards until the grown-up turns them on', async () => {
    const { uid } = await parent()
    expect((await call(db, uid, 'get_account')).learners[0].on_leaderboard).toBe(false)
  })
  it('exports without PIN secrets and deletes everything', async () => {
    const { uid, learner } = await placed()
    await play(uid, learner, await call(db, uid, 'start_lesson', { p_learner: learner }))
    const data = await call(db, uid, 'export_my_data')
    expect(data.profiles[0].words.length).toBeGreaterThan(0)
    expect(JSON.stringify(data)).not.toMatch(/pin_hash|pin_salt/)
    await call(db, uid, 'delete_account')
    for (const t of ['app.accounts where id', 'app.learners where account_id']) expect((await one(db, `select count(*)::int as n from ${t} = $1`, [uid])).n).toBe(0)
    expect((await one(db, 'select count(*)::int as n from app.progress where learner_id = $1', [learner])).n).toBe(0)
  })
})

describe('lessons', () => {
  it('never sends the answer and refuses a second grading of one question', async () => {
    const { uid, learner } = await placed()
    const lesson = await call(db, uid, 'start_lesson', { p_learner: learner })
    expect(Object.keys(lesson.question).sort()).toEqual(['choices', 'prompt', 'say', 't'])
    await call(db, uid, 'submit_answer', { p_learner: learner, p_lesson: lesson.id, p_pos: 0, p_choice: 0 })
    await expect(call(db, uid, 'submit_answer', { p_learner: learner, p_lesson: lesson.id, p_pos: 0, p_choice: 0 })).rejects.toThrow(/already answered/)
  })
  it('asks a missed word again and puts it back in box 1', async () => {
    const { uid, learner } = await placed()
    const lesson = await call(db, uid, 'start_lesson', { p_learner: learner })
    const end = await play(uid, learner, lesson, (pos) => pos !== 0)
    expect(end.lesson.length).toBe(lesson.length + 1)
    expect(end.summary.wrong).toBe(1)
  })
  it('pays XP for a word once a day, so replaying cannot farm points', async () => {
    const { uid, learner } = await placed()
    let total = 0
    for (let i = 0; i < 9; i++) total += (await play(uid, learner, await call(db, uid, 'start_lesson', { p_learner: learner }))).summary.xp
    expect((await call(db, uid, 'get_home', { p_learner: learner })).xp).toBe(total)
    // Every word met pays at most once today, plus at most one finishing bonus per lesson.
    const met = (await one(db, 'select count(*)::int as n from app.progress where learner_id = $1', [learner])).n
    expect(total).toBeLessThanOrEqual(met * 10 + 9 * 10)
    // A review of words already paid for today earns nothing at all.
    await db.query('update app.progress set due = current_date - 1 where learner_id = $1', [learner])
    const review = await play(uid, learner, await call(db, uid, 'start_lesson', { p_learner: learner, p_review: true }))
    expect(review.summary).toMatchObject({ xp: 0, coins: 0 })
  })
  it('unlocks the next unit at 80% mastered, then the next level', async () => {
    const { uid, learner } = await placed(4)
    const units = (await one(db, 'select max(unit)::int as n from app.words where grade = 4')).n
    let ups = 0, levelUp = false
    for (let i = 0; i < units * 20 && !levelUp; i++) {
      const end = await play(uid, learner, await call(db, uid, 'start_lesson', { p_learner: learner }))
      if (end.summary.unit_up) ups++
      levelUp = end.summary.level_up
    }
    expect(ups).toBe(units - 1)
    expect((await call(db, uid, 'get_home', { p_learner: learner })).level).toBe(5)
  }, 300_000)
  it('can build every question type at every grade', async () => {
    const rows = await db.query<{ id: string; t: string }>('select w.id, t from app.words w, unnest(app.types_for(w)) t')
    expect(rows.rows.length).toBeGreaterThan(1000)
    const bad = await db.query(`select w.id, t, q from app.words w, unnest(app.types_for(w)) t, lateral (select app.question(w.id, t) as q) x
      where (q ->> 'a') is null or jsonb_array_length(q -> 'choices') <> (case when t = 'feel' then 3 else 4 end)
        or (select count(distinct c) from jsonb_array_elements_text(q -> 'choices') c) <> jsonb_array_length(q -> 'choices')
        or q -> 'choices' @> 'null' or coalesce(q ->> 'prompt', '') = ''
        or (t = 'blank' and strpos(q ->> 'prompt', '_____') = 0)`)
    expect(bad.rows).toEqual([])
  }, 240_000)
  it('places a learner lower when they miss and higher when they do not', async () => {
    const low = await parent(6), high = await parent(6)
    const run = async (p: { uid: string; learner: string }, right: boolean) =>
      (await play(p.uid, p.learner, await call(db, p.uid, 'start_placement', { p_learner: p.learner }), () => right)).summary.level
    expect(await run(low, false)).toBe(0)
    expect(await run(high, true)).toBe(7) // never more than one level above the school grade
  })
  it('needs the starting check before lessons from grade 2 up', async () => {
    const { uid, learner } = await parent(5)
    await expect(call(db, uid, 'start_lesson', { p_learner: learner })).rejects.toThrow(/starting check/)
  })
})

describe('rewards, leagues and classes', () => {
  it('pays quests once and sells only what the coins cover', async () => {
    const { uid, learner } = await placed()
    await expect(call(db, uid, 'claim_quest', { p_learner: learner, p_code: 'lesson' })).rejects.toThrow(/nothing/)
    await play(uid, learner, await call(db, uid, 'start_lesson', { p_learner: learner }))
    await call(db, uid, 'claim_quest', { p_learner: learner, p_code: 'lesson' })
    await expect(call(db, uid, 'claim_quest', { p_learner: learner, p_code: 'lesson' })).rejects.toThrow(/nothing/)
    await expect(call(db, uid, 'buy_item', { p_learner: learner, p_code: 'pirate_hat' })).rejects.toThrow(/not enough/)
    await expect(call(db, uid, 'set_look', { p_learner: learner, p_slot: 'hat', p_value: 'pirate_hat' })).rejects.toThrow(/don't have/)
    await db.query('update app.learners set coins = 500 where id = $1', [learner])
    await call(db, uid, 'buy_item', { p_learner: learner, p_code: 'pirate_hat' })
    await call(db, uid, 'set_look', { p_learner: learner, p_slot: 'hat', p_value: 'pirate_hat' })
    expect((await call(db, uid, 'get_shop', { p_learner: learner })).outfit).toEqual({ hat: 'pirate_hat' })
  })
  it('shows only opted-in profiles and hides them at once when turned off', async () => {
    const a = await placed(), b = await placed()
    await call(db, a.uid, 'update_learner', { p_learner: a.learner, p_on_leaderboard: true })
    for (const p of [a, b]) await play(p.uid, p.learner, await call(db, p.uid, 'start_lesson', { p_learner: p.learner }))
    const board = await call(db, a.uid, 'get_league', { p_learner: a.learner })
    expect(board.rows.filter((r: any) => r.me)).toHaveLength(1)
    expect(board.rows).toHaveLength(1)
    expect(Object.keys(board.rows[0]).sort()).toEqual(['adj', 'animal', 'color', 'crown', 'me', 'outfit', 'xp'])
    await call(db, a.uid, 'update_learner', { p_learner: a.learner, p_on_leaderboard: false })
    expect((await call(db, a.uid, 'get_league', { p_learner: a.learner })).rows).toEqual([])
  })
  it('lets a grown-up join a class by code, and only teachers see rosters', async () => {
    const teacher = await newUser(db)
    await call(db, teacher, 'setup_account', { p_kind: 'teacher' })
    const id = await call<string>(db, teacher, 'create_class', { p_grade: 4, p_name: 3 })
    const code = (await call(db, teacher, 'list_classes'))[0].code
    const { uid, learner } = await placed()
    await expect(call(db, uid, 'list_classes')).rejects.toThrow(/teachers only/)
    expect((await call(db, uid, 'join_class', { p_learner: learner, p_code: code.toLowerCase() })).ok).toBe(true)
    expect((await call(db, teacher, 'list_classes'))[0].students).toHaveLength(1)
    for (let i = 0; i < 5; i++) expect((await call(db, uid, 'join_class', { p_learner: learner, p_code: 'ZZZZZZ' })).ok).toBe(false)
    expect((await call(db, uid, 'join_class', { p_learner: learner, p_code: code })).reason).toMatch(/Too many/)
    await call(db, teacher, 'manage_class', { p_class: id, p_action: 'remove', p_learner: learner })
    expect((await call(db, teacher, 'list_classes'))[0].students).toEqual([])
  })
})
