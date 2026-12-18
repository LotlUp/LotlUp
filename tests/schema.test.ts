import { describe, expect, it } from 'vitest'
import { call, freshDb, newUser, one } from './harness'

describe('schema upkeep', () => {
  it('indexes every foreign key and gives every table a primary key', async () => {
    const db = await freshDb()
    const fks = await db.query(`select c.conrelid::regclass::text as tbl, c.conname from pg_constraint c
      where c.contype = 'f' and c.connamespace = 'app'::regnamespace and not exists (
        select 1 from pg_index i where i.indrelid = c.conrelid and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] @> c.conkey)`)
    expect(fks.rows).toEqual([])
    const keyless = await db.query(`select c.relname from pg_class c where c.relnamespace = 'app'::regnamespace and c.relkind = 'r'
      and not exists (select 1 from pg_index i where i.indrelid = c.oid and i.indisprimary)`)
    expect(keyless.rows).toEqual([])
  }, 30_000)

  it('keeps one unfinished lesson per child however often "start" is called', async () => {
    const db = await freshDb()
    const uid = await newUser(db)
    await call(db, uid, 'setup_account', { p_kind: 'parent', p_birth_year: 1990, p_birth_month: 1 })
    const learner = await call<string>(db, uid, 'create_learner_profile', { p_adj: 0, p_animal: 1, p_grade: 4, p_pin: [1, 2, 3] })
    await db.query('update app.learners set placed = true where id = $1', [learner])
    for (let i = 0; i < 5; i++) await call(db, uid, 'start_lesson', { p_learner: learner })
    expect((await one(db, 'select count(*)::int as n from app.lessons where learner_id = $1', [learner])).n).toBe(1)
  }, 30_000)

  it('reports a week of practice and the words still tricky', async () => {
    const db = await freshDb()
    const uid = await newUser(db)
    await call(db, uid, 'setup_account', { p_kind: 'parent', p_birth_year: 1990, p_birth_month: 1 })
    const learner = await call<string>(db, uid, 'create_learner_profile', { p_adj: 0, p_animal: 1, p_grade: 4, p_pin: [1, 2, 3] })
    const today = (await one(db, 'select app.today(account_id)::text as d from app.learners where id = $1', [learner])).d
    expect(await call(db, uid, 'learner_report', { p_learner: learner })).toMatchObject({ today, days: [], tricky: [] })
    await db.query(`insert into app.days (learner_id, day, xp, lessons) values ($1, $2::date, 30, 2), ($1, $2::date - 9, 50, 3)`, [learner, today])
    await db.query(`insert into app.progress (learner_id, word_id, box, seen, due) values ($1, 'g4-achieve', 1, 3, $2::date), ($1, 'g4-vast', 4, 5, $2::date), ($1, 'g4-rigid', 1, 1, $2::date)`, [learner, today])
    const report = await call(db, uid, 'learner_report', { p_learner: learner })
    expect(report.days).toEqual([{ day: today, xp: 30, lessons: 2 }]) // older than a week is left out
    expect(report.tricky.map((t: { word: string }) => t.word)).toEqual(['achieve']) // met twice or more and still weak
  }, 30_000)
})
