import { configDefaults, defineConfig } from 'vitest/config'

// These suites test Crimsprint's database schema. Its migrations were not ported (supabase/migrations/ starts empty;
// the originals are in reference/crimsprint/ for reading only), so they cannot run. Session 3 writes LotlUp's 0001
// migration with its own PGlite tests; delete or rewrite these then.
const crimsprintSchemaSuites = [
  'tests/db.test.ts',
  'tests/db4b.test.ts',
  'tests/dbAudit.test.ts',
  'tests/dbAuth.test.ts',
  'tests/dbAvatars.test.ts',
  'tests/dbClasses.test.ts',
  'tests/dbCrown.test.ts',
  'tests/dbPages.test.ts',
  'tests/dbPath.test.ts',
  'tests/dbSecurity.test.ts',
  'tests/legacyExamMigration.test.ts',
  'tests/psat.test.ts',
]

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, 'reference/**', ...crimsprintSchemaSuites],
  },
})
