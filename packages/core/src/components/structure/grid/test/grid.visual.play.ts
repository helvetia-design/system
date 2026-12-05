import { expectScreenshot, fluidViewportTests, screenshot, test } from '@helvetia-design/playwright'

const TAG = 'grid'
const VARIANTS = [
  'basic',
  'col-sizes',
  'numeric-sizes',
  'multiline',
  'row-gap',
  'gapless',
  'centered',
  'vcentered',
  'mobile',
] as const

const image = screenshot(TAG)

test.beforeEach('Setup', async ({ page }) => {
  await page.setupVisualTest(`/components/structure/${TAG}/test/${TAG}.style.html`)
})

VARIANTS.forEach(variant => {
  test(variant, async ({ page }) => {
    const el = page.getByTestId(variant)
    await expectScreenshot(el, image(variant))
  })
})

// Breakpoint boundaries: 768 (tablet) and 1024 (md/lg) flip one px apart
for (const width of [767, 768, 1023, 1024]) {
  test.describe(`responsive @ ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } })

    test(`responsive-${width}`, async ({ page }) => {
      await expectScreenshot(page.getByTestId('responsive'), image(`responsive-${width}`))
    })
  })
}

// fluid viewports; `fluid-` prefix keeps names clear of the responsive-<width> baselines above
fluidViewportTests(['responsive', 'container-width', 'col-sizes'], n => image(`fluid-${n}`))
