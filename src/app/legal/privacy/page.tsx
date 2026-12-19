import { Doc } from '@/components/Doc'
import { brand } from '@/config/brand'

export const metadata = { title: `Privacy · ${brand.appName}` }

export default function Privacy() {
  return (
    <Doc title="Privacy notice" draft>
      <p>{brand.appName} is a vocabulary app. We try to hold as little about you as we can.</p>
      <h2>What we store</h2>
      <ul>
        <li>For a grown-up account: an email address and a password (stored only as a hash by our sign-in provider).</li>
        <li>For a 13+ learner’s own account: also the birth month and year.</li>
        <li>For each learner profile: a nickname picked from a fixed list, school grade, avatar, a scrambled picture code, learning progress, points, coins, streaks, badges and any events joined.</li>
        <li>Your time zone, so streaks and daily quests reset at your midnight.</li>
      </ul>
      <h2>What we don’t collect</h2>
      <p>No real names, full birth dates, photos, voice recordings, location or messages. There are no ads, no third-party trackers and no chat.</p>
      <h2>Who processes it</h2>
      <p>Supabase (database and sign-in) and Vercel (hosting). Words are read aloud by your own device.</p>
      <h2>Your choices</h2>
      <p>A grown-up can see, download and delete every profile, or the whole account, in the grown-ups area. Child profiles stay off leaderboards unless a grown-up turns them on. Events show only your own progress and, for team events, one combined total with no names.</p>
      <h2>Contact</h2>
      <p>{brand.supportEmail}</p>
    </Doc>
  )
}
