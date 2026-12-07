import { expect, test } from '@helvetia-design/playwright'

test.describe('a11y', () => {
  test('basic', async ({ page, a11y }) => {
    await page.mount(`
      <button id="trigger-basic">Hover over me</button>
      <ds-tooltip reference="trigger-basic" open>Tooltip content</ds-tooltip>
    `)
    await a11y('ds-tooltip')
  })

  test('dismissed', async ({ page, a11y }) => {
    await page.mount(`
      <button id="trigger-dismissed">Hover over me</button>
      <ds-tooltip reference="trigger-dismissed">Tooltip content</ds-tooltip>
    `)
    await a11y('ds-tooltip')
  })

  test.describe('placements', () => {
    const placements = ['top', 'right', 'bottom', 'left'] as const

    placements.forEach(placement => {
      test(placement, async ({ page, a11y }) => {
        await page.mount(`
          <button id="trigger-${placement}">Hover over me</button>
          <ds-tooltip reference="trigger-${placement}" placement="${placement}" open>Tooltip content</ds-tooltip>
        `)
        await a11y('ds-tooltip')
      })
    })
  })
})

/**
 * MOTION — 1.4.13 holds with and without reduced motion
 * ─────────────────────────────────────────────────────
 * Fade duration and the pinned transform are covered by tooltip.component.play.ts › motion. Under
 * reduce the exit fade (100ms) equals the hover grace period, so hoverable is re-proven here.
 */

test.describe('motion', () => {
  const MARKUP = `
    <button id="trigger">Hover over me</button>
    <ds-tooltip reference="trigger" placement="top">Tooltip content</ds-tooltip>`

  ;(['reduce', 'no-preference'] as const).forEach(reducedMotion => {
    test.describe(reducedMotion, () => {
      test.beforeEach(async ({ page }) => {
        await page.emulateMedia({ reducedMotion })
        await page.mount(MARKUP)
      })

      test('focus shows it, Escape hides it and keeps focus on the trigger', async ({ page, a11y }) => {
        const tooltip = page.locator('ds-tooltip')
        const trigger = page.locator('#trigger')
        await trigger.focus()
        await expect(tooltip).toHaveAttribute('aria-hidden', 'false')
        await expect(tooltip.locator('[part="container"]')).toHaveCSS('opacity', '1')
        await a11y('ds-tooltip')

        await page.keyboard.press('Escape')
        await expect(tooltip).toHaveAttribute('aria-hidden', 'true')
        await expect(tooltip.locator('[part="container"]')).toHaveCSS('visibility', 'hidden')
        await expect(trigger).toBeFocused()
      })

      test('pointer can move from the trigger onto the tooltip without it disappearing', async ({ page }) => {
        const tooltip = page.locator('ds-tooltip')
        await page.locator('#trigger').hover()
        await expect(tooltip).toHaveAttribute('aria-hidden', 'false')

        const box = (await tooltip.locator('[part="container"]').boundingBox())!
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 })
        // eslint-disable-next-line playwright/no-wait-for-timeout -- proving a delayed dismiss does not fire needs elapsed time
        await page.waitForTimeout(300)
        await expect(tooltip).toHaveAttribute('aria-hidden', 'false')
        await expect(tooltip.locator('[part="container"]')).toHaveCSS('visibility', 'visible')

        await page.mouse.move(box.x + box.width + 200, box.y + box.height + 200)
        await expect(tooltip).toHaveAttribute('aria-hidden', 'true')
      })
    })
  })
})
