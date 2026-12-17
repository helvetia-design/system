import { expectScreenshot, screenshot, test } from '@helvetia-design/playwright'
import { HOST_VARIANTS, TAG, VARIANTS } from './choice-list.variants'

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

  HOST_VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const el = page.getByTestId(variant)
      await expectScreenshot(el, image(variant))
    })
  })
})

test.describe('focus', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/structure/${TAG}/test/${TAG}.visual.html`)
  })

  test('focus-option', async ({ page }) => {
    const el = page.getByTestId('single-check')
    await el.locator('ds-choice-item[value="b"]').focus()
    await expectScreenshot(el, image('focus-option'))
  })

  test('focus-link', async ({ page }) => {
    const el = page.getByTestId('none')
    await el.locator('ds-choice-item[value="a"] [part="item"]').focus()
    await expectScreenshot(el, image('focus-link'))
  })
})
