import { expectScreenshot, screenshot, test } from '@helvetia-design/playwright'
import { TAG, VARIANTS } from './accordion-list.variants'

const image = screenshot(TAG)

test.beforeEach('Setup', async ({ page }) => {
  await page.setupVisualTest(`/components/structure/${TAG}/test/${TAG}.visual.html`)
})

VARIANTS.forEach(variant => {
  test(variant, async ({ page }) => {
    const el = page.getByTestId(variant)
    await expectScreenshot(el, image(variant))
  })
})

/** Real pointer and keyboard input on the first enabled row of `basic`, since forced states are not in the fixture. */
test.describe('interaction states', () => {
  test('hover', async ({ page, isMobile }) => {
    test.skip(isMobile, 'touch devices have no hover')
    const el = page.getByTestId('basic')
    await el.locator('ds-accordion-list').first().hover()
    await expectScreenshot(el, image('state-hover'))
  })

  test('pressed', async ({ page, isMobile }) => {
    test.skip(isMobile, 'touch devices have no persistent pressed state')
    const el = page.getByTestId('basic')
    await el.locator('ds-accordion-list').first().hover()
    await page.mouse.down()
    await expectScreenshot(el, image('state-pressed'))
    await page.mouse.up()
  })

  test('focus-visible', async ({ page }) => {
    const el = page.getByTestId('basic')
    await page.keyboard.press('Tab')
    await expectScreenshot(el, image('state-focus-visible'))
  })
})
