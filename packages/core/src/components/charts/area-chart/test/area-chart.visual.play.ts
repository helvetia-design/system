import type { Page } from '@playwright/test'
import { expect, expectScreenshot, screenshot, test } from '@helvetia-design/playwright'
import { HOST_VARIANTS, TAG } from './area-chart.variants'

const image = screenshot(TAG)
const PAGE_URL = `/components/charts/${TAG}/test/${TAG}.visual.html`

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(PAGE_URL)
  })

  HOST_VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })
})

test.describe('area focus', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(PAGE_URL)
  })

  const focusSecondPoint = async (page: Page) => {
    const section = page.getByTestId('basic')
    await section.locator('[role="gridcell"]').first().focus()
    await page.keyboard.press('ArrowRight')
    await expect(section.locator('.ds-area-chart__focus-ring')).toBeVisible()
    return section
  }

  test('area-focus', async ({ page }) => {
    const section = await focusSecondPoint(page)
    await expectScreenshot(section, image('area-focus'))
  })

  test('area-focus-forced-colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const section = await focusSecondPoint(page)
    await expectScreenshot(section, image('area-focus-forced-colors'))
  })
})
