import { expectScreenshot, fluidViewportTests, screenshot, test } from '@helvetia-design/playwright'

const TAG = 'form'
const VARIANTS = [
  'basic',
  'disabled',
  'invalid',
  'numeric-sizes',
  'numeric-mixed',
  'semantic-sizes',
  'responsive-half',
  'responsive-thirds',
  'responsive-multi-breakpoint',
  'semantic-responsive',
  'complex-layout',
  'container-responsive',
] as const

const image = screenshot(TAG)

test.beforeEach('Setup', async ({ page }) => {
  await page.setupVisualTest(`/components/forms/${TAG}/test/${TAG}.style.html`)
})

VARIANTS.forEach(variant => {
  test(variant, async ({ page }) => {
    const el = page.getByTestId(variant)
    await expectScreenshot(el, image(variant))
  })
})

fluidViewportTests(['responsive-half', 'responsive-multi-breakpoint', 'complex-layout', 'container-responsive'], n =>
  image(`fluid-${n}`),
)
