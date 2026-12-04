import { expectScreenshot, test } from '../extend'

// Fluid range 360–1440: per-test viewport; 200 % zoom = 720 @2x (WCAG 1.4.4)
export const FLUID_VIEWPORTS = [
  { name: '360', viewport: { width: 360, height: 900 }, deviceScaleFactor: 1 },
  { name: '768', viewport: { width: 768, height: 900 }, deviceScaleFactor: 1 },
  { name: '1024', viewport: { width: 1024, height: 900 }, deviceScaleFactor: 1 },
  { name: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  { name: 'zoom-200', viewport: { width: 720, height: 900 }, deviceScaleFactor: 2 },
]

/** One desktop screenshot test per variant and fluid viewport, named `<variant>-<viewport>`. */
export function fluidViewportTests(variants: string[], image: (name: string) => string) {
  for (const { name, viewport, deviceScaleFactor } of FLUID_VIEWPORTS) {
    test.describe(`@ ${name}`, () => {
      test.use({ viewport, deviceScaleFactor })

      variants.forEach(variant => {
        test(`${variant} @ ${name}`, async ({ page, isMobile }) => {
          test.skip(isMobile, 'Runs only on desktop')
          await expectScreenshot(page.getByTestId(variant), image(`${variant}-${name}`))
        })
      })
    })
  }
}
