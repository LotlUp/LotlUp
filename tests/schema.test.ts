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
})
