# LotlUp — Session 1: Fork & foundation

Read CLAUDE.md and planning/PLAN.md first. They are binding.

SRC  = /Users/legend/Desktop/Claude Projects/SAT PREP Platform   (Crimsprint — READ-ONLY)
DEST = /Users/legend/Desktop/Claude Projects/Vocab PREP Platform (LotlUp — work here only)

New services (all separate from Crimsprint):
- GitHub repo: LotlUp/LotlUp (private, created by John with a README so main exists)
- Supabase: organization "LotlUp", project "LotlUp" (created by John; GitHub integration OFF)
- Vercel: new project "lotlup" (you create it in this session)

## Crimsprint rules (repeat of CLAUDE.md, never break)
- SRC folder and Crimsprint's repo are read-only. Copy files out; never edit, delete, rename, move, commit, push or open PRs there. Read-only git only, as `git --no-optional-locks -C "$SRC" ...`.
- Never connect to, run SQL on, or apply migrations to Crimsprint's Supabase project. Never change its Vercel project, env vars or domains.
- Don't copy .env files, keys, Supabase project refs, .vercel/, .git/, supabase/.temp/ or user data. Copy code only.
- If any step would touch Crimsprint, STOP and ask John.
- Never use rsync --delete / --remove-source-files, mv, or any command that writes inside SRC.

## Goal
DEST becomes a working, rebranded copy of Crimsprint's code with a fresh git history, linked to the NEW GitHub repo, Supabase project and Vercel project, plus a guard script proving nothing points at Crimsprint.

## Steps

0. Preflight
   - Confirm cwd is DEST. DEST must contain only CLAUDE.md, planning/, .claude/settings.json. Keep all three; don't overwrite them.

1. Record Crimsprint identifiers (read-only, for the guard script)
   - From SRC/.env.local read ONLY the NEXT_PUBLIC_SUPABASE_URL line (e.g. with grep) and extract the project ref. Never print, read or copy any other line or key.
   - If they exist, read SRC/supabase/.temp/project-ref and the projectId in SRC/.vercel/project.json.
   - Get the GitHub remote: git --no-optional-locks -C "$SRC" remote get-url origin
   - Save these (refs/IDs/URLs only, no keys) to scripts/crimsprint-identifiers.txt.

2. Copy (read-only on SRC)
   - First: touch /tmp/lotlup-copy-marker
   - rsync -a from SRC to DEST:
     - Copy into DEST: src/, public/, tests/, package.json, package-lock.json, tsconfig.json, next.config.ts, eslint.config.mjs, .gitignore, next-env.d.ts, and supabase/ EXCEPT supabase/.temp and supabase/migrations.
     - Copy for reference only into DEST/reference/crimsprint/: supabase/migrations/, docs/, design/, scripts/, README.md, AGENTS.md. Never run or apply anything there.
     - Copy .env.example ONLY after checking it holds placeholders, not real values; otherwise write a fresh placeholder version.
     - Never copy: .env.local or any other .env*, .git, .next, node_modules, .vercel, supabase/.temp, .claude, .impeccable, screenshots, data/, tsconfig.tsbuildinfo, .DS_Store.
   - In DEST/supabase/config.toml set project_id = "lotlup".
   - Prove SRC is unchanged:
     find "$SRC" -newer /tmp/lotlup-copy-marker -not -path '*/node_modules/*' -not -path '*/.next/*'
     It must print nothing. If it prints anything, STOP and tell John.

3. Secret and identifier scan of DEST (excluding reference/, planning/, scripts/crimsprint-identifiers.txt)
   - Search for: Crimsprint's Supabase ref, "supabase.co" URLs, JWT-looking strings (eyJ...), sb_secret_, sb_publishable_, service_role, Vercel IDs.
   - Replace any hardcoded value in code with env var reads. Report every hit.

4. Fresh git + new repo
   - git init in DEST. .gitignore must cover .env* (with !.env.example), .vercel, supabase/.temp, node_modules, .next.
   - Add origin = https://github.com/LotlUp/LotlUp.git (confirm the URL with John). Verify it is NOT Crimsprint's remote from step 1.
   - git fetch; create branch session-01-foundation from origin/main.

5. Install + baseline
   - npm ci, then lint, tests, build. Record results before any rebrand edits.

6. New Supabase project
   - Ask John for the LotlUp project ref. Verify it differs from Crimsprint's ref; if it matches, STOP.
   - Do NOT run `supabase link` yourself (it asks for the DB password interactively, and the password must never go in chat).
     Give John this exact command to run in his own Terminal, then wait for him to say it's done:
       cd "/Users/legend/Desktop/Claude Projects/Vocab PREP Platform" && npx supabase link --project-ref <NEW_REF>
     Then confirm supabase/.temp/project-ref holds the new ref.
   - Any other command that waits for typed input (logins, prompts): stop and give John the command to run in Terminal instead.
   - Write .env.local with the new project's URL and publishable/anon key, using only the variable names .env.example lists. Never print key values in chat or logs.
   - No service-role key unless the copied code requires one; if it does, tell John which code needs it.
   - Do NOT run db push, migrations or SQL. supabase/migrations/ stays empty this session.
   - List dashboard steps John must do by hand: confirm the GitHub integration is OFF; Auth site URL + redirect URLs; the email template for the 6-digit code (match what the copied code expects; check reference/crimsprint/docs); turn off unused auth providers; confirm Data API on, "auto-grant API access to new tables" OFF, "auto-enable RLS" ON.

7. New Vercel project
   - Create a NEW project named lotlup and link DEST to it. Check the installed CLI's --help for exact commands.
   - If any prompt offers or selects Crimsprint's project, STOP.
   - Verify .vercel/project.json projectId differs from Crimsprint's.
   - Connect the LotlUp/LotlUp repo. Add the Supabase env vars for development, preview and production. No domain.

8. Rebrand groundwork (no redesign yet — Session 2)
   - Create src/config/brand.ts:
     appName "LotlUp", mascotName "Lotl", mascotSpecies "axolotl", tagline "Learn new words every day!", supportEmail placeholder.
     Replace every user-facing "Crimsprint" string, page metadata, the manifest, and package.json name with this config (package name "lotlup").
   - Palette: find where Crimsprint defines its theme (CSS variables / Tailwind theme) and replace with LotlUp tokens. Starting values:
       pink #FF7EB6, pink-strong #C2185B, lagoon #2DD4BF, lagoon-strong #0F766E,
       sunny #FFD23F, grape #A78BFA, grape-strong #6D28D9, sky #38BDF8, sky-strong #0369A1,
       leaf #4ADE80, leaf-strong #15803D, coral #FB7185, error-strong #B91C1C,
       cream (background) #FFF8F1, surface #FFFFFF, ink (text) #1F1B2E, ink-soft #4B4560.
     Rule: light colors are fills with ink text; "-strong" colors carry white text or are text on cream/white.
   - Add tests/theme/contrast.test.ts computing the WCAG contrast ratio for every text/background pair the tokens allow: ≥ 4.5:1 normal text, ≥ 3:1 large text and UI borders. If a pair fails, darken the "-strong" shade until it passes; report final hex values.
   - Fonts via next/font: Nunito (UI), Andika (displayed vocabulary words).
   - Global prefers-reduced-motion rule disabling non-essential animation.
   - Leave raccoon art and SAT features in place; list where they are for Session 2.

9. Guard script
   - Create scripts/check-no-crimsprint.sh + npm script "check:crimsprint". Exit 1 if:
     - any file outside node_modules, .next, .git, reference/, planning/, scripts/crimsprint-identifiers.txt contains Crimsprint's Supabase ref, its Vercel projectId, or its GitHub repo slug;
     - git remote -v contains Crimsprint's remote;
     - .vercel/project.json or supabase/.temp/project-ref holds Crimsprint's IDs;
     - .env.local contains Crimsprint's Supabase ref.
   - Warn (don't fail) on any remaining case-insensitive "crimsprint" in src/ or public/.
   - Run it; it must pass.

10. Finish
   - lint, tests (incl. contrast), build, check:crimsprint — all pass.
   - Commit to session-01-foundation. Push the branch only.
   - Confirm `gh repo view --json nameWithOwner` returns LotlUp/LotlUp, then open a PR to main. Never push to main.
   - Add anything legal-relevant to planning/PHASE2_CHECKLIST.md.

## Do NOT
- Touch SRC (see rules).
- Write or apply migrations, or run SQL on any project.
- Redesign components, delete SAT features, or change auth flows (later sessions).
- Commit .env.local, .vercel/ or supabase/.temp/.

## Acceptance checks
- [ ] find-newer check on SRC printed nothing.
- [ ] origin is LotlUp/LotlUp; PR open from session-01-foundation.
- [ ] Supabase link + .env.local point at the LotlUp ref; no migrations applied.
- [ ] Vercel project lotlup linked; the PR has a preview deployment.
- [ ] No user-facing "Crimsprint" text; brand comes from src/config/brand.ts.
- [ ] Contrast test passes; final palette hex values reported.
- [ ] lint, tests, build, check:crimsprint all pass.

## Report back (paste-ready)
1. SRC unchanged proof (command + output).
2. Files/folders copied vs excluded.
3. Secret/identifier scan hits and fixes.
4. Repo URL, PR URL, Vercel project + preview URL, Supabase ref (refs only, no keys).
5. Baseline vs final lint/test/build results.
6. Final palette values and contrast results.
7. Where raccoon art and SAT features live (for Session 2).
8. Manual steps John still needs to do.
9. Phase 2 checklist additions and open questions.
