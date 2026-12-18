import { expectScreenshot, fluidViewportTests, screenshot, test } from '@helvetia-design/playwright'
import { TAG, VARIANTS } from './carousel.variants'

const image = screenshot(TAG)

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/structure/${TAG}/test/${TAG}.visual.html`)
  })

  VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })

  fluidViewportTests(['product', 'slides-with-dots', 'responsive-items-per-view'], n => image(`fluid-${n}`))
})
