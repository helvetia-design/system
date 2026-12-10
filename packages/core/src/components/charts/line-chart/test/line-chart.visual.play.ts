import type { Page } from '@playwright/test'
import { expect, expectScreenshot, screenshot, test } from '@helvetia-design/playwright'
import { HOST_VARIANTS, TAG } from './line-chart.variants'

const image = screenshot(TAG)

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/charts/${TAG}/test/${TAG}.visual.html`)
  })

  HOST_VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })
})

test.describe('timeline thumb focus', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/charts/${TAG}/test/${TAG}.visual.html`)
  })

  const focusStartThumb = async (page: Page) => {
    const section = page.getByTestId('timeline')
    const thumb = section.locator('.ds-line-chart__timeline-thumb[data-handle="start"]').first()
    await thumb.focus()
    await page.keyboard.press('ArrowRight')
    await expect(thumb.locator('.ds-line-chart__focus-ring')).toHaveCSS('display', 'inline')
    return section
  }

  test('timeline-thumb-focus', async ({ page }) => {
    const section = await focusStartThumb(page)
    await expectScreenshot(section, image('timeline-thumb-focus'))
  })

  test('timeline-thumb-focus-forced-colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const section = await focusStartThumb(page)
    await expectScreenshot(section, image('timeline-thumb-focus-forced-colors'))
  })
})
