// The one place the app and mascot names live. Rename here, not in components (see planning/PLAN.md).
export const brand = {
  appName: 'LotlUp',
  mascotName: 'Lotl',
  mascotSpecies: 'axolotl',
  tagline: 'Learn new words every day!',
  // Placeholder until a real support inbox exists.
  supportEmail: 'support@example.com',
} as const

export type Brand = typeof brand
