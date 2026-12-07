import { test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-badge></ds-badge>`)
  await a11y('ds-badge')
})

test.describe('colors', () => {
  const COLORS = ['grey', 'danger', 'warning', 'success', 'red', 'yellow', 'green', 'purple'] as const
  COLORS.forEach(color => {
    test(color, async ({ page, a11y }) => {
      await page.mount(`<ds-badge color="${color}">42</ds-badge>`)
      await a11y(`ds-badge`)
    })
  })
})

// Pulse iterations and `none` under reduce (2.2.2) are covered by badge.component.play.ts › motion.
test('pulse under reduced motion', async ({ page, a11y }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.mount(`<ds-badge pulse>1</ds-badge>`)
  await a11y('ds-badge')
})
