import { expectScreenshot, screenshot, test } from '@helvetia-design/playwright'
import { HOST_VARIANTS, TAG } from './segment.variants'

const STYLE_VARIANTS = [
  'basic',
  'narrow',
  'description',
  'long-content',
  'vertical',
  'vertical-on-mobile',
  'disabled',
  'invalid',
  'invalid-disabled',
]

const image = screenshot(TAG)

test.describe('style', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/forms/${TAG}/test/${TAG}.style.html`)
  })

  STYLE_VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      if (variant === 'narrow') await page.setViewportSize({ width: 320, height: 640 })
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(`style-${variant}`))
    })
  })
})

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/forms/${TAG}/test/${TAG}.visual.html`)
  })

  HOST_VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      if (variant === 'narrow') await page.setViewportSize({ width: 320, height: 640 })
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })
})
