import { describe, expect, it } from 'vitest'
import { freshDb } from './harness'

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
})
