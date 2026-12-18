# LotlUp

Vocabulary practice for kindergarten to grade 12, with Lotl the axolotl. Next.js + Supabase.

## Try it on this computer (no accounts or keys needed)

```bash
npm install
npm run dev:local
```

Open http://localhost:3100. This runs the app against an in-memory stand-in for Supabase on your machine; nothing is
saved and no real service is contacted. Demo sign-ins are at the top of `scripts/local-backend.ts`. The email code is
always `123456`.

## Checks

```bash
npm test
npm run lint
npm run build
npm run check:crimsprint
```

## Words

One file per grade in `content/words/`. Every file starts as `status: draft`. To publish a grade, check the words, set
`status: approved`, fill in `reviewed_by` and `reviewed_at`, then run `npm run seed`. Only approved files are written to
`supabase/seed.sql`, the file that gets loaded into a real database.

## Layout

- `supabase/migrations/` — database. Tables are private; the browser only calls the functions in `public`.
- `src/app/` — screens. `src/proxy.ts` keeps signed-out visitors out of the app.
- `planning/` — the plan, the publishing steps and the legal checklist.
