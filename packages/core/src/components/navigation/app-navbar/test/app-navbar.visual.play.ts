import { test, expectScreenshot, screenshot, FLUID_VIEWPORTS } from '@helvetia-design/playwright'
import { TAG, VARIANTS } from './app-navbar.variants'

const image = screenshot(TAG)

VARIANTS.forEach(({ name, file }) => {
  test(name, async ({ page }) => {
    await page.setupVisualTest(`/components/navigation/${TAG}/test/${file}`)
    await expectScreenshot(page, image(name))
  })
})

// Fixture has no data-testid sections: whole page per viewport
for (const { name: vp, viewport, deviceScaleFactor } of FLUID_VIEWPORTS) {
  test.describe(`@ ${vp}`, () => {
    test.use({ viewport, deviceScaleFactor })

    VARIANTS.forEach(({ name, file }) => {
      test(`${name} @ ${vp}`, async ({ page, isMobile }) => {
        // eslint-disable-next-line playwright/no-skipped-test
        test.skip(isMobile, 'Runs only on desktop')
        await page.setupVisualTest(`/components/navigation/${TAG}/test/${file}`)
        await expectScreenshot(page, image(`${name}-${vp}`))
      })
    })
  })
}
