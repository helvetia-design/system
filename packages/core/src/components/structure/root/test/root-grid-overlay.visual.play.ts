import { expectScreenshot, screenshot, test } from '@helvetia-design/playwright'

const TAG = 'root-grid-overlay'

const image = screenshot(TAG)

// The overlay is a fixed full-viewport layer on ds-root, so each breakpoint gets a
// full-page screenshot with the overlay turned on via the ?ds-grid URL parameter.
const BREAKPOINT_VIEWPORTS = [
  { name: 'sm-min', viewport: { width: 320, height: 900 } },
  { name: 'sm', viewport: { width: 360, height: 900 } },
  { name: 'md', viewport: { width: 768, height: 900 } },
  { name: 'lg', viewport: { width: 1024, height: 900 } },
  { name: 'xl', viewport: { width: 1700, height: 900 } },
  { name: 'xl-max', viewport: { width: 2560, height: 900 } },
]

for (const { name, viewport } of BREAKPOINT_VIEWPORTS) {
  test.describe(`@ ${name}`, () => {
    test.use({ viewport })

    test(`overlay on @ ${name}`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'Runs only on desktop')
      await page.setupVisualTest(`/components/structure/root/test/${TAG}.visual.html?ds-grid`)
      await expectScreenshot(page, image(`overlay-${name}`))
    })
  })
}
