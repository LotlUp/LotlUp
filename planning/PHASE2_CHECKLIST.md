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

## Added in the Phase 1 build
- [ ] Picture code: stored as a salted hash of three pictures (only 1,728 combinations); it keeps siblings apart, it is
      not account security. Five wrong tries lock the profile for five minutes.
- [ ] A time zone is stored per account (for daily streaks).
- [ ] The age screen remembers an under-13 answer only for the browser tab; decide whether that is enough.
- [ ] Under 13, "I'm the grown-up" is not checked in any way (QA pass 1); needs a legal and design look.
- [ ] Words are read aloud by the device's speech engine; some browser voices send text to their maker.

## Third parties
- [ ] Supabase, Vercel (hosting/analytics off?), TTS vendor, any fonts/CDNs — review each.
- [ ] No ads, no third-party trackers, no analytics SDKs on child pages.
- [ ] Vercel project `lotlup` (Session 1) sits on a Hobby-plan team shared with other personal projects. Hobby terms
      are non-commercial only: move to a Pro/team account before any commercial launch, and keep Vercel Analytics /
      Speed Insights off (none are installed).
- [ ] Fonts: Nunito + Andika via `next/font/google` are downloaded at build time and served from our own domain
      (no runtime request to Google). Both are SIL Open Font License; confirm and keep the notice.
- [ ] Supabase Auth emails (6-digit code) are sent by Supabase's default mailer until a custom SMTP provider is
      chosen; review sender, template wording to parents/teens, and the SMTP vendor's terms.

## Content & IP
- [ ] Trademark/name clearance for "LotlUp" (renamed from "Lotl", which the App Store app "Stay With Lotl" uses for an axolotl + dress-up app). Mascot is named "Lotl" by John's choice; include the mascot name in the trademark review.
- [ ] Word lists, definitions, sentences: source + license audit.
- [ ] Picture set license + attribution (ShareAlike implications if CC BY-SA).
- [ ] TTS vendor terms (commercial use, children's content).
- [ ] AI-generated content review records.
- [x] Raccoon art and SAT question seed removed (Phase 1 build). `reference/crimsprint/` is still in the repo: decide.
- [ ] Teacher accounts let any adult self-declare as a teacher with no verification. Ties into the school-authorization
      question above.
- [ ] Word lists are AI-drafted (about 150 per grade) and unreviewed; keep the review record in each file's header.

## Other
- [ ] Terms of service. Accessibility statement (a plain page is at `/legal/accessibility`; audit still to do).
- [ ] Non-US users: GDPR (child consent ages), UK Age Appropriate Design Code, US state laws.

## Events and look (added 2026-12-19, migration 0010)
- Events run by themselves from `app.events` (weekly, weekend, monthly team, season). Change goals, prizes or add seasons with a new migration.
- John to check: event goals feel fair for each age; the Team Reef target (5,000) suits the real number of players; season list and dates.
- Team totals are added up on request; move to a stored counter if a month ever has thousands of players.
- Try on a real phone: add to home screen (new icons), sounds, confetti.
