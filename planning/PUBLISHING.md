# Before LotlUp can be published

Status (2026-12-19): live at https://lotlup.vercel.app. The app passes its tests against a local stand-in, and the main
flows (sign-up, child and teacher accounts, lessons, shop, class join, account deletion) were tried there. Migrations
0001–0009 are applied to LotlUp's Supabase project, and the live database holds 1,980 **draft** words, loaded as a trial.
Sign-up with real emails has not been confirmed end to end.

## Only you can do these

Legal and business
- [ ] Children's privacy (COPPA) review by a lawyer, including how parental consent is collected. See `PHASE2_CHECKLIST.md`.
- [ ] Real privacy notice and terms (the pages in the app are marked as drafts), publisher name and address.
- [ ] A real support email; replace `support@example.com` in `src/config/brand.ts`.
- [ ] Trademark check of "LotlUp" and "Lotl".
- [ ] Vercel: the current Hobby plan is for non-commercial use only. Move to Pro before charging or running a business on it.

Content
- [ ] Review the 1,980 AI-drafted words and mark each grade `approved`. Project rule: only approved words go into the database.
- [ ] Add more words: about 150 per grade (fifteen units of 10) is a start, not yet a full school year.
- [ ] Decide on recorded audio and pictures. Today the device reads words aloud and pictures are emoji.

Decide
- [ ] The GitHub repo is public and `reference/crimsprint/` (SAT app code and migrations) is in it, along with
      `scripts/crimsprint-identifiers.txt`. Keep, remove, or make the repo private.

## Going live, in order (ask before each)

1. ~~Push the `phase-1-build` branch and open a pull request.~~ Done (pull request 2).
2. ~~Apply migrations 0001–0004 to LotlUp's project.~~ Done.
3. ~~Apply migrations 0005–0009.~~ Done.
4. Review words and mark them `approved` (the live ones are drafts until then), `npm run seed`, then load
   `supabase/seed.sql` into the same project.
5. Supabase → Authentication: keep "Confirm email" on and add a real email sender (see Sign-in emails below).
6. On the live site, with a real email: sign-up, a child profile, a lesson, the grown-ups area, a class join, and
   deleting the account.

## Sign-in emails

- The free plan's built-in sender only delivers to members of the Supabase organization, sends very few emails an hour,
  and its wording can't be edited. The app accepts the link in that default email for sign-up and password reset.
- Before anyone else can sign up: set up a custom SMTP sender (needs a domain and an email-provider account), then
  uncomment the templates in `supabase/config.toml` and run `supabase config push`.
- Auth settings (site address, 6-digit codes, 8-character passwords) are kept in `supabase/config.toml`.

## Database notes

- Free Supabase projects pause after about a week without use. A live app needs a paid plan.
- Supabase's advisor warnings about "SECURITY DEFINER" functions and tables with no policies are the intended design:
  tables are closed, and signed-in users go through functions that check ownership.
- Its speed suggestions (six foreign keys without an index, one table without a primary key) were fixed by 0005.

## Known limits

- The grown-ups password prompt and the picture code keep children out of screens. They are not a security boundary:
  anyone holding a signed-in device can call the database functions for that same account.
- The starting check and the streak rules have only been tried in tests, not with children.
- A diligent learner finishes a grade's 150 words in about ten weeks of one lesson a day (110 took 50 days in a simulation), then gets reviews
  only. More words per grade would be needed for a full year.
- A correct answer moves a word up a strength level even if it wasn't due yet, so a keen learner can master words in
  days instead of about two weeks.
- Accessibility: keyboard focus, labels, contrast and reduced motion were built in; no screen-reader or formal audit yet.
