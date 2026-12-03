import { configureAxe } from 'vitest-axe'

// jsdom has no real layout/rendering engine, so colour-contrast can't be
// computed there — scripts/check-contrast.mjs covers contrast instead.
export const axe = configureAxe({
  rules: {
    'color-contrast': { enabled: false },
  },
})
