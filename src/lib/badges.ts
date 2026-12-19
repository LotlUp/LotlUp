// Lifetime badges, worked out from numbers the learner already has. Event badges come from the database.
import type { Home } from './learner'

type Stat = 'seen' | 'mastered' | 'longest_streak' | 'xp'
export const BADGES: { emoji: string; title: string; stat: Stat; goal: number; how: string }[] = [
  { emoji: '🐣', title: 'First words', stat: 'seen', goal: 10, how: 'Meet 10 words' },
  { emoji: '📚', title: 'Word collector', stat: 'seen', goal: 100, how: 'Meet 100 words' },
  { emoji: '🌟', title: 'Word master', stat: 'mastered', goal: 25, how: 'Master 25 words' },
  { emoji: '🏆', title: 'Word champion', stat: 'mastered', goal: 150, how: 'Master 150 words' },
  { emoji: '🔥', title: 'On a roll', stat: 'longest_streak', goal: 3, how: 'A 3-day streak' },
  { emoji: '🚀', title: 'Full week', stat: 'longest_streak', goal: 7, how: 'A 7-day streak' },
  { emoji: '💎', title: 'Full month', stat: 'longest_streak', goal: 30, how: 'A 30-day streak' },
  { emoji: '✨', title: 'Star keeper', stat: 'xp', goal: 2000, how: 'Collect 2,000 stars' },
]
export const earned = (home: Home) => BADGES.map((b) => ({ ...b, have: Math.min(home[b.stat], b.goal), done: home[b.stat] >= b.goal }))
