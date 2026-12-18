# Before LotlUp can be published

Status: the app runs and passes its tests against a local stand-in. It has **not** run against the real Supabase project
or a Vercel preview, and no migration has been applied anywhere.

## Only you can do these

Legal and business
- [ ] Children's privacy (COPPA) review by a lawyer, including how parental consent is collected. See `PHASE2_CHECKLIST.md`.
- [ ] Real privacy notice and terms (the pages in the app are marked as drafts), publisher name and address.
- [ ] A real support email; replace `support@example.com` in `src/config/brand.ts`.
- [ ] Trademark check of "LotlUp" and "Lotl".
- [ ] Vercel: the current Hobby plan is for non-commercial use only. Move to Pro before charging or running a business on it.

Content
- [ ] Review the 390 AI-drafted words and mark each grade `approved`. Until then the real app has **no words**.
- [ ] Add more words: 30 per grade (three units of 10) is enough to test, not enough to teach a school year.
- [ ] Decide on recorded audio and pictures. Today the device reads words aloud and pictures are emoji.

Decide
- [ ] The GitHub repo is public and `reference/crimsprint/` (SAT app code and migrations) is in it, along with
      `scripts/crimsprint-identifiers.txt`. Keep, remove, or make the repo private.

## Going live, in order (ask before each)

1. Push the `phase-1-build` branch and open a pull request.
2. Confirm the linked Supabase project is LotlUp's, then apply migrations 0001–0004.
3. `npm run seed`, then load `supabase/seed.sql` into the same project.
4. Supabase → Authentication: keep "Confirm email" on; make the sign-up, reset and resend emails show the 6-digit code
   (`{{ .Token }}`); set the site URL; add a real email sender (the built-in one is heavily rate limited).
5. Set the two `NEXT_PUBLIC_SUPABASE_*` values in Vercel and test the preview: sign-up, code email, a child profile, a
   lesson, the grown-ups area, a class join, and deleting an account.
6. Merge.

## Known limits

- The grown-ups password prompt and the picture code keep children out of screens. They are not a security boundary:
  anyone holding a signed-in device can call the database functions for that same account.
- The starting check and the streak rules have only been tried in tests, not with children.
- A correct answer moves a word up a strength level even if it wasn't due yet, so a keen learner can master words in
  days instead of about two weeks.
- Accessibility: keyboard focus, labels, contrast and reduced motion were built in; no screen-reader or formal audit yet.
- `npm audit` reports one moderate advisory in a build dependency (`sharp` → `semver`); `npm audit fix` clears it.
