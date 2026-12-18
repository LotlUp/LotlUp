import { Doc } from '@/components/Doc'
import { brand } from '@/config/brand'

export const metadata = { title: `Help · ${brand.appName}` }

export default function Help() {
  return (
    <Doc title="Help">
      <h2>How learning works</h2>
      <p>Each word has a strength from 0 to 5. A right answer makes it stronger and it comes back after a longer wait. A miss brings it back soon. A word is mastered at strength 4 after being answered two different ways. Master 8 of every 10 words to open the next unit.</p>
      <h2>Streaks and coins</h2>
      <p>Finish a lesson each day to keep your streak. A streak freeze from the shop covers one missed day. Coins come from lessons and quests.</p>
      <h2>Forgot the picture code?</h2>
      <p>A grown-up can pick new pictures in the grown-ups area.</p>
      <h2>Forgot the password?</h2>
      <p>Use “Forgot password?” on the sign-in screen.</p>
      <h2>No sound?</h2>
      <p>Check that sound is on under Me, and that the device isn’t muted.</p>
      <h2>Contact</h2>
      <p>{brand.supportEmail}</p>
    </Doc>
  )
}
