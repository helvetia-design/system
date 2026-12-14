import { DsCounter, expect, recordMotion, test } from '@helvetia-design/playwright'

test('default', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" description="Description"></ds-counter>`)
  await a11y('ds-counter')
})

test('with value', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" value="5"></ds-counter>`)
  await a11y('ds-counter')
})

test('at min', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" value="0" min="0" max="10"></ds-counter>`)
  await a11y('ds-counter')
})

test('at max', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" value="10" min="0" max="10"></ds-counter>`)
  await a11y('ds-counter')
})

test('disabled', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" value="5" disabled></ds-counter>`)
  await a11y('ds-counter')
})

test('readonly', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" value="5" readonly></ds-counter>`)
  await a11y('ds-counter')
})

test('invalid', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" value="5" invalid invalid-text="Validation Error"></ds-counter>`)
  await a11y('ds-counter')
})

test('success', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" value="5" color="success"></ds-counter>`)
  await a11y('ds-counter')
})

test('warning', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" value="5" color="warning"></ds-counter>`)
  await a11y('ds-counter')
})

test('with min/max/step', async ({ page, a11y }) => {
  await page.mount(`<ds-counter label="Label" min="0" max="10" step="1" value="5"></ds-counter>`)
  await a11y('ds-counter')
})

/**
 * MOTION — under reduced motion the value swaps instantly (2.3.3)
 * ─────────────────────────────────────────────────────
 * The single rendered value node is covered by counter.component.play.ts › motion.
 */

test.describe('motion', () => {
  const MOTION_CASES = [
    { reducedMotion: 'reduce', slides: false },
    { reducedMotion: 'no-preference', slides: true },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, slides }) => {
    test(`${reducedMotion}: ArrowUp ${slides ? 'slides' : 'swaps'} the value, focus stays`, async ({ page, a11y }) => {
      await page.emulateMedia({ reducedMotion })
      await page.mount(`<ds-counter label="Label" value="3"></ds-counter>`)
      const counter = new DsCounter(page.locator('ds-counter'))
      await page.keyboard.press('Tab')

      const motion = recordMotion(page)
      await page.keyboard.press('ArrowUp')
      await expect(counter.valueDisplay).toContainText('4')
      expect((await motion).some(name => name.startsWith('ds-counter-value'))).toBe(slides)
      expect(await page.evaluate(() => document.activeElement?.localName)).toBe('ds-counter')
      await a11y('ds-counter')
    })
  })
})

test('slotted invalid text gets the alert icon and role alert (3.3.1, 4.1.3)', async ({ page, a11y }) => {
  await page.mount(
    `<ds-counter label="Guests" value="5" invalid><span slot="invalid-text">Too many guests</span></ds-counter>`,
  )
  await expect(page.locator('ds-counter').getByRole('alert')).toHaveCount(1)
  await expect(page.locator('ds-counter #description ds-icon[name="alert"]')).toHaveCount(1)
  await a11y('ds-counter')
})
