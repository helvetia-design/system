import { expect, mountAnimated, test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-spinner></ds-spinner>`)
  await a11y('ds-spinner')
})

/**
 * MOTION — reduced motion slows the loop, never stops it, so loading still reads (2.3.3, 2.2.2 n/a: essential)
 * ─────────────────────────────────────────────────────
 * The logo variation is a Lottie animation slowed in JS (setSpeed); not observable from CSS, not covered.
 */

test.describe('motion', () => {
  const MOTION_CASES = [
    { reducedMotion: 'reduce', duration: '6.4s' },
    { reducedMotion: 'no-preference', duration: '1.6s' },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, duration }) => {
    test(`${reducedMotion}: circle loop runs at ${duration}`, async ({ page, a11y }) => {
      await page.emulateMedia({ reducedMotion })
      await mountAnimated(page, `<ds-spinner variation="circle"></ds-spinner>`)
      const inner = page.locator('ds-spinner #inner')
      await expect(inner).toHaveCSS('animation-duration', duration)
      await expect(inner).toHaveCSS('animation-play-state', 'running')
      expect(await inner.evaluate(el => el.getAnimations().map(a => a.playState))).toEqual(['running'])
      await a11y('ds-spinner')
    })
  })
})
