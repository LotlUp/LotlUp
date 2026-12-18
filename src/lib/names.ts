// The only words a nickname or class name can be made of. The database stores indexes (0–23), never text.
export const ADJECTIVES = ['Bubbly', 'Sunny', 'Brave', 'Clever', 'Happy', 'Zippy', 'Mighty', 'Gentle', 'Sparkly', 'Jolly', 'Speedy', 'Cozy',
  'Curious', 'Lucky', 'Swift', 'Merry', 'Bright', 'Bouncy', 'Kind', 'Peppy', 'Cheery', 'Nimble', 'Snazzy', 'Calm']
export const ANIMALS = ['Otter', 'Panda', 'Fox', 'Koala', 'Turtle', 'Penguin', 'Dolphin', 'Owl', 'Rabbit', 'Tiger', 'Seal', 'Gecko',
  'Puffin', 'Beaver', 'Llama', 'Falcon', 'Hedgehog', 'Whale', 'Panther', 'Badger', 'Octopus', 'Frog', 'Lynx', 'Walrus']
export const nickname = (adj: number, animal: number) => `${ADJECTIVES[adj] ?? 'New'} ${ANIMALS[animal] ?? 'Friend'}`
export const className = (name: number, grade: number) => `${gradeName(grade)} ${ANIMALS[name] ?? ''}s`
export const gradeName = (grade: number) => (grade === 0 ? 'Kindergarten' : `Grade ${grade}`)

/** The pictures a PIN is made of (three of these, in order). */
export const PIN_PICTURES = [['🍎', 'apple'], ['🚀', 'rocket'], ['🐶', 'dog'], ['⭐', 'star'], ['🌈', 'rainbow'], ['⚽', 'ball'],
  ['🎈', 'balloon'], ['🐢', 'turtle'], ['🍓', 'strawberry'], ['🚂', 'train'], ['🌻', 'flower'], ['🐳', 'whale']] as const

export const BANDS = ['Sprouts', 'Explorers', 'Trailblazers', 'Navigators', 'Voyagers']
