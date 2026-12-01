# LotlUp (kids vocabulary app) — rules for Claude Code

Read `planning/PLAN.md` before starting any session. Keep `planning/PHASE2_CHECKLIST.md` updated.

## Work only in this folder
All work happens in `/Users/legend/Desktop/Claude Projects/Vocab PREP Platform`.

## Crimsprint is READ-ONLY (never break these)
Crimsprint = `/Users/legend/Desktop/Claude Projects/SAT PREP Platform`, its GitHub repo, its Supabase project, its Vercel project.
- Copy files out of the Crimsprint folder only. Never edit, delete, rename, move, commit, push, or open pull requests there. Never run git write commands there (for read-only git, use `git --no-optional-locks -C ...`).
- Never connect to, run SQL on, or apply migrations to Crimsprint's Supabase project. Never change its Vercel project, environment variables, or domains.
- Never copy Crimsprint's `.env*` files, keys, Supabase project refs, `.vercel/`, `.git/`, `supabase/.temp/`, or user data. Copy code only; LotlUp gets fresh credentials.
- If any step would touch Crimsprint, STOP and ask John first.
- Run `npm run check:crimsprint` before every push.

## Git
- Work on a feature branch and open a PR. Never push to main. John merges after testing the Vercel preview.

## Database
- Migrations are numbered files in `supabase/migrations/`. Write them, never apply them, until John says "apply 00XX". Before applying, confirm the linked project is LotlUp's, not Crimsprint's.
- Supabase's GitHub integration must stay OFF for this project (it would auto-apply migrations on push). If you find it on, STOP and tell John.
- Supabase project settings: Data API on; "Grant API access to new tables automatically" OFF; "Enable RLS on new tables automatically" ON. Every migration still grants/revokes and enables RLS explicitly.
- Never edit an old migration. Never change an existing function's signature; add a new function instead.
- RLS on every table. App actions go through SECURITY DEFINER functions with `SET search_path = ''`. EXECUTE is granted to `authenticated` only and revoked from `public` and `anon`. No direct table access from the browser.
- Every DB change has tests (PGlite + vitest). Run tests, lint, and build before pushing.

## Kids' privacy (Phase 1 groundwork)
- Collect as little personal data as possible. Birth month/year only, never a full date.
- Nicknames come from a preset list. No chat, no free text between users.
- All learner-profile creation goes through one function and one module, so a consent step can be added later.
- No real-money purchases. No ads, no third-party trackers.

## Reports
End each session with: what changed, files touched, test/lint/build results, migrations written (not applied), anything John must do by hand, Phase 2 checklist additions, open questions.
