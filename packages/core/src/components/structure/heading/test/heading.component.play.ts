import { DsHeading, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-heading>Hello World</ds-heading>
    `)

    const dsHeading = new DsHeading(page.locator('ds-heading'))

    await dsHeading.assertToBeVisible()
    await dsHeading.assertToContainText('Hello World')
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
