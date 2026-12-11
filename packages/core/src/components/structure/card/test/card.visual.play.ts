import { expectScreenshot, fluidViewportTests, screenshot, test } from '@helvetia-design/playwright'
import { TAG, VARIANTS } from './card.variants'

const image = screenshot(TAG)

test.describe('style', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/structure/${TAG}/test/${TAG}.style.html`)
  })

  VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(`style-${variant}`))
    })
  })
})

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/structure/${TAG}/test/${TAG}.visual.html`)
  })

  VARIANTS.filter(variant => variant !== 'html-tags').forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })

  fluidViewportTests(['image-teaser'], n => image(`fluid-${n}`))

  test('offset-parent', async ({ page }) => {
    const el = page.getByTestId('offset-parent')
    await expectScreenshot(el, image('offset-parent'))
  })
})
