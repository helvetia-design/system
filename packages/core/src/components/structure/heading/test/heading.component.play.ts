import { DsHeading, type DsPage, expect, test } from '@helvetia-design/playwright'

const settleFrames = (page: DsPage) =>
  page.evaluate(async () => {
    for (let i = 0; i < 10; i++) await new Promise(resolve => requestAnimationFrame(resolve))
  })

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-heading>Hello World</ds-heading>
    `)

    const dsHeading = new DsHeading(page.locator('ds-heading'))

    await dsHeading.assertToBeVisible()
    await dsHeading.assertToContainText('Hello World')
  })

  test.describe('auto-level', () => {
    const LONG_TEXT = 'A very long heading text that has to wrap onto several lines inside a narrow container'

    test('should keep its size when the heading fits on one line', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.mount(`
        <div style="width: 1000px">
          <ds-heading level="h2" auto-level="h4">Title</ds-heading>
        </div>
      `)
      await page.waitForChanges()
      await settleFrames(page)

      await expect(page.locator('ds-heading')).toHaveClass(/(^|\s)is-2xl(\s|$)/)
    })

    test('should keep a valid size class when auto-level is larger than level', async ({ page }) => {
      await page.mount(`
        <div style="width: 80px">
          <ds-heading level="h3" auto-level="h1">${LONG_TEXT}</ds-heading>
        </div>
      `)
      await page.waitForChanges()
      await settleFrames(page)

      await expect(page.locator('ds-heading')).toHaveClass(/(^|\s)is-(5xl|4xl|3xl|2xl|xl|lg|md|base)(\s|$)/)
    })

    test('should step down to the size of auto-level and stop there', async ({ page }) => {
      await page.mount(`
        <div style="width: 80px">
          <ds-heading level="h1" auto-level="h3">${LONG_TEXT}</ds-heading>
        </div>
      `)
      await page.waitForChanges()
      await settleFrames(page)

      await expect(page.locator('ds-heading')).toHaveClass(/(^|\s)is-xl(\s|$)/)
    })
  })

  test('should let the public --heading-mt override the space margin', async ({ page }) => {
    await page.mount(`
      <div style="--heading-mt: 30px">
        <ds-heading space="bottom">Hello World</ds-heading>
      </div>
    `)

    await expect(page.locator('ds-heading')).toHaveCSS('margin-top', '30px')
  })
})
