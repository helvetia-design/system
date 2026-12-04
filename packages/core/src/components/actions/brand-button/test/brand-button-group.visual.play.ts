import { expectScreenshot, screenshot, test } from '@helvetia-design/playwright'

const TAG = 'brand-button-group'
const VARIANTS = ['basic', 'group', 'long-labels', 'column-group', 'wide', 'two-row-button-group']

const image = screenshot(TAG)

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/actions/brand-button/test/${TAG}.visual.html`)
  })

  VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })
})
