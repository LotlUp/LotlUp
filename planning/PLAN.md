# LotlUp — Product Plan (Phase 1)

App name: **LotlUp** (chosen because "Lotl" is taken: the App Store app "Stay With Lotl" uses an
axolotl mascot with dress-up). Mascot: an axolotl named "Lotl" (John's choice). A quick web search
found no exact "LotlUp" match, but a trademark check is still needed (see PHASE2_CHECKLIST.md).
Keep the app and mascot names in ONE config file (`src/config/brand.ts`).

English vocabulary only. Built laptop-first (desktop browser), then iPad, then phone.

## Hard rule: Crimsprint is read-only
Crimsprint lives at `/Users/legend/Desktop/Claude Projects/SAT PREP Platform`.
- Copy files out of it once (Session 1). After Session 1, no session needs to open that folder.
- Never edit, delete, rename, move, commit, push, open PRs, or run git write commands there.
- Never connect to, query, or migrate Crimsprint's Supabase project. Never touch its Vercel project, env vars, or domains.
- Never copy `.env*`, keys, Supabase project refs, `.vercel/`, `.git/`, `supabase/.temp/`, or user data.
- If any step would touch Crimsprint, STOP and ask John.

## Accounts (decision: families + classrooms + 13+ self sign-up)
- Sign-up starts with a neutral age screen: "When were you born?" (month + year). Not "Are you over 13?".
  Store only birth month/year, never the full date.
- **13 and older**: own account, email + 6-digit code (same pattern as Crimsprint).
- **Under 13**: shown "Ask a grown-up to set up LotlUp"; the flow becomes a parent/teacher sign-up.
  Nothing typed by the child is stored if they stop there.
- **Parent account**: email + 6-digit code. Owns several child learner profiles.
- **Teacher account** (later session): creates classes with a join code.
- Child profiles have no email or password. A child opens their profile by tapping their avatar
  and entering a 3-picture PIN.
- Nicknames are chosen from a preset list (adjective + animal, e.g. "Bubbly Otter"). No free text
  anywhere between users. No chat.
- ALL learner-profile creation goes through one DB function (`create_learner_profile`) and one
  app module (`src/lib/accounts/`). Phase 2 inserts the consent step there.
- Note: whether the age-screen approach is allowed for LotlUp at all depends on whether the FTC
  would treat it as "primarily child-directed" or "mixed audience". Legal review in Phase 2.
  Phase 1 must work either way (every profile can be put behind consent).

## Grade bands
| Band | Grades | UI style | Question types |
|---|---|---|---|
| Sprouts | K–1 | Pictures + audio, almost no reading, huge tap targets | Listen-and-pick picture, picture-to-word (audio), sound-alike pairs |
| Explorers | 2–3 | Picture + short word, audio on everything | Above + read-and-pick, simple meaning (read aloud) |
| Trailblazers | 4–5 | Definitions, sentences | Definition, synonym, fill-in-the-blank |
| Navigators | 6–8 | Context, antonyms, word parts | Above + antonym, context clue, prefix/suffix/root |
| Voyagers | 9–12 | Advanced academic vocab, nuance | Above + "best word for this sentence", connotation |

Each grade level = units of ~10 words. Leagues are separated by band (no 5-year-olds vs 17-year-olds).

## Learning loop
1. Lesson = ~10–12 questions: 3–4 new words + review words that are due.
2. Spaced repetition: per learner per word, Leitner boxes 0–5 with intervals 0, 1, 3, 7, 14, 30 days.
   Correct → up one box. Wrong → back to box 1 and re-asked later in the same lesson.
3. Mastered = box ≥ 4 AND answered correctly in ≥ 2 different question types.
4. Unit unlocks the next unit at 80% mastered. Finishing all units in a grade → level-up celebration.
5. Placement: K–1 start at the beginning. Grade 2+ do a short adaptive check (~10 words) and start
   one level below where they struggle.
6. Answers are graded on the server (SECURITY DEFINER function), which awards XP/coins. The browser
   never sends "I earned X XP".

## Crimsprint systems
| Keep (port) | Change | Drop |
|---|---|---|
| XP, streaks, quests, shop with earned coins, layered dressing room, weekly leagues + crowns, PGlite/vitest DB tests, SECURITY DEFINER pattern, email + 6-digit code for adults/teens | Auth → parent/teacher/teen + child profiles + picture PIN; leaderboards show preset nickname + avatar only, per band; lessons → word practice engine; diagnostic → placement; raccoon → axolotl; crimson → bright palette | SAT/PSAT question bank and scoring, SAT diagnostic, typed usernames, any free text between users, any real-money purchases |

## Content
- Words, definitions, example sentences live in the repo as data files with `status: draft | approved`,
  `source`, `license`, `reviewed_by`, `reviewed_at`. Only `approved` content is imported into the DB.
- AI-drafted content is always `draft` until John reviews it.
- Pictures: start with an openly licensed emoji/icon set (license + attribution to verify per set).
- Audio: pre-generated TTS clips (vendor TBD, terms to verify). Dev fallback: browser speechSynthesis.
- Media files hosted with the app on Vercel, not in Supabase storage (free-plan storage limits).

## Look
Bright, happy, high-contrast. Laptop-first. Tokens in one place; every text/background pair tested
for WCAG AA contrast (4.5:1 normal text, 3:1 large text/UI). Fonts: Nunito (UI) + Andika (word
display, made for beginning readers). Respect prefers-reduced-motion everywhere.

## Phase 1 sessions
1. Fork & foundation — copy code, fresh git, new GitHub/Supabase/Vercel, brand config, palette, Crimsprint guard script.
2. Strip SAT content, app shell, design system components, accessibility baseline.
3. Database foundation (0001): accounts, learner profiles, RLS, base functions, PGlite tests.
4. Accounts UI: age screen, adult + teen sign-up, child profile creation, profile picker, picture PIN, preset nicknames.
5. Word content model + import pipeline + small dev word set (K–2).
6. Practice engine 1: Sprouts/Explorers question types, audio, lesson flow, server grading.
7. Practice engine 2: older-band question types, spaced repetition, mastery, unit unlock, level-up, placement.
8. XP, coins, streaks.
9. Quests.
10. Shop (earned coins only).
11. Dressing room v1: layered axolotl rig, item slots, art pipeline.
12. Dressing room v2: animations (reduced-motion aware), color variants, the "wow" polish.
13. Leagues + leaderboards per band, crowns.
14. Teacher accounts + classes + join codes.
15. Content production: full K–12 lists, audio, pictures, review pass.
16. Responsive pass (iPad, phone), accessibility audit, security review, Phase 1 wrap-up.

## Working rules (every session)
- Feature branch + PR. Never push to main. John merges after testing the Vercel preview.
- Migrations: numbered files in `supabase/migrations/`. Written, never applied, until John says "apply 00XX".
  Before applying, confirm the linked project ref is LotlUp's (see `scripts/check-no-crimsprint.sh`).
  Never edit an old migration. Never change an existing function signature; add a new function.
- RLS on every table. App actions go through SECURITY DEFINER functions with `SET search_path = ''`,
  EXECUTE granted to `authenticated` only (revoked from `public` and `anon`). No direct table access from the browser.
- Tests for every DB change (PGlite + vitest), plus lint and build, before pushing.
