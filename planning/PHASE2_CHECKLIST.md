# Phase 2 checklist (legal / children's privacy) — running list

Add an item whenever a Phase 1 session creates something legal will need to handle.

## COPPA basics
- [ ] Legal review: is LotlUp "primarily child-directed" or "mixed audience"? If primarily
      child-directed, the age-screen exception does not apply and every user must be treated as a child.
- [ ] Age screen design review (neutral birth month/year; what happens on retry).
- [ ] Verifiable parental consent method for family accounts (insert into `create_learner_profile`).
- [ ] Classroom accounts: school/teacher authorization approach (FTC did not finalize ed-tech
      provisions in the 2025 amendments; FERPA interaction).
- [ ] Compliance with the amended COPPA Rule (compliance date April 22, 2026). Confirm each new
      requirement with a lawyer (e.g. written data-retention policy, security program — verify).
- [ ] Privacy policy + direct notice to parents.
- [ ] Parent controls: view, export, delete a child's data; delete account.
- [ ] Data retention + deletion schedule (inactive profiles, unverified sign-ups).

## Data inventory (keep updated)
- Adult/teen: email, birth month/year.
- Child profile: preset nickname, grade, avatar/outfit, picture-PIN hash, learning progress, XP/coins/streaks.
- No full birth dates, real names, photos, voice recordings, location, or free text.
- [ ] Is a preset nickname + avatar on leaderboards OK for under-13s? Option to hide.

## Third parties
- [ ] Supabase, Vercel (hosting/analytics off?), TTS vendor, any fonts/CDNs — review each.
- [ ] No ads, no third-party trackers, no analytics SDKs on child pages.
- [ ] Vercel project `lotlup` (Session 1) sits on a Hobby-plan team shared with other personal projects. Hobby terms
      are non-commercial only: move to a Pro/team account before any commercial launch, and keep Vercel Analytics /
      Speed Insights off (none are installed).
- [ ] Fonts: Nunito + Andika via `next/font/google` are downloaded at build time and served from our own domain
      (no runtime request to Google). Both are SIL Open Font License; confirm and keep the notice.
- [ ] Inherited Desmos calculator (`NEXT_PUBLIC_DESMOS_API_KEY`, SAT math tools) loads a third-party script.
      Removed with SAT features in Session 2; confirm it's gone.
- [ ] Supabase Auth emails (6-digit code) are sent by Supabase's default mailer until a custom SMTP provider is
      chosen; review sender, template wording to parents/teens, and the SMTP vendor's terms.

## Content & IP
- [ ] Trademark/name clearance for "LotlUp" (renamed from "Lotl", which the App Store app "Stay With Lotl" uses for an axolotl + dress-up app). Mascot is named "Lotl" by John's choice; include the mascot name in the trademark review.
- [ ] Word lists, definitions, sentences: source + license audit.
- [ ] Picture set license + attribution (ShareAlike implications if CC BY-SA).
- [ ] TTS vendor terms (commercial use, children's content).
- [ ] AI-generated content review records.
- [ ] Inherited Crimsprint material still in the repo after Session 1: raccoon art (`public/mascot/`, `src/app/icon.png`),
      SAT question seed (`supabase/seed.sql`, `seed-items.json`), and `reference/crimsprint/`. Confirm all
      SAT/raccoon content is removed or replaced before launch, and decide whether `reference/` stays in the repo.
- [ ] Teacher mode (inherited `ClassPilot`) lets any user self-declare as a teacher with no verification. Ties into
      the school-authorization question above; revisit in the teacher-accounts session.

## Other
- [ ] Terms of service. Accessibility statement.
- [ ] Non-US users: GDPR (child consent ages), UK Age Appropriate Design Code, US state laws.
