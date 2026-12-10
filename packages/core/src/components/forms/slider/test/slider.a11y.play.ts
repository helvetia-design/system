import { DsSlider, expect, recordMotion, test } from '@helvetia-design/playwright'

test('default', async ({ page, a11y }) => {
  await page.mount(`<ds-slider label="Label" description="Description"></ds-slider>`)
  await a11y('ds-slider')
})

test('with value', async ({ page, a11y }) => {
  await page.mount(`<ds-slider label="Label" value="42"></ds-slider>`)
  await a11y('ds-slider')
})

test('disabled', async ({ page, a11y }) => {
  await page.mount(`<ds-slider label="Label" value="42" disabled></ds-slider>`)
  await a11y('ds-slider')
})

test('readonly', async ({ page, a11y }) => {
  await page.mount(`<ds-slider label="Label" value="42" readonly></ds-slider>`)
  await a11y('ds-slider')
})

test('invalid', async ({ page, a11y }) => {
  await page.mount(`<ds-slider label="Label" value="42" invalid invalid-text="Validation Error"></ds-slider>`)
  await a11y('ds-slider')
})

test('success', async ({ page, a11y }) => {
  await page.mount(`<ds-slider label="Label" value="42" color="success"></ds-slider>`)
  await a11y('ds-slider')
})

test('warning', async ({ page, a11y }) => {
  await page.mount(`<ds-slider label="Label" value="42" color="warning"></ds-slider>`)
  await a11y('ds-slider')
})

test('with min/max/step', async ({ page, a11y }) => {
  await page.mount(`<ds-slider label="Label" min="0" max="10" step="1" value="5"></ds-slider>`)
  await a11y('ds-slider')
})

/**
 * MOTION — under reduced motion the value tooltip fades in place (motion-plan gate 4; 2.3.3)
 * ─────────────────────────────────────────────────────
 */

test.describe('motion', () => {
  const MOTION_CASES = [
    { reducedMotion: 'reduce', animates: false },
    { reducedMotion: 'no-preference', animates: true },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, animates }) => {
    test(`${reducedMotion}: keyboard focus shows the value tooltip ${animates ? 'flying in' : 'without travel'}`, async ({
      page,
      a11y,
    }) => {
      await page.emulateMedia({ reducedMotion })
      await page.mount(`<ds-slider label="Label" value="42"></ds-slider>`)
      const slider = new DsSlider(page.locator('ds-slider'))

      const motion = recordMotion(page)
      await page.keyboard.press('Tab')
      await expect(slider.handle).toBeFocused()
      await expect(slider.handle.locator('.noUi-tooltip')).toBeVisible()
      const motions = await motion
      expect(motions).toContain('opacity')
      expect(motions.includes('transform')).toBe(animates)
      await a11y('ds-slider')
    })
  })
})
