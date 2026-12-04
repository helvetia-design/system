import { DsClose, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should be visible', async ({ page }) => {
    await page.mount(`
      <ds-close></ds-close>
    `)

    const dsClose = new DsClose(page.locator('ds-close'))

    await dsClose.assertToBeVisible()
  })

  test('should click', async ({ page }) => {
    await page.mount(`
      <ds-close></ds-close>
    `)

    const dsClose = new DsClose(page.locator('ds-close'))

    await dsClose.click()
  })

  test('should show its label as tooltip instead of native title', async ({ page }) => {
    await page.mount(`
      <ds-close></ds-close>
    `)

    const nativeButton = page.locator('ds-close button')
    const tooltip = page.locator('ds-close ds-tooltip')

    await expect(nativeButton).not.toHaveAttribute('title')
    await expect(tooltip).toHaveText('Schliessen')

    await nativeButton.hover()
    await expect(tooltip).toHaveAttribute('aria-hidden', 'false')
  })
})

test.describe('action', () => {
  test('names the button "Schliessen" (default language de) by default', async ({ page }) => {
    await page.mount(`<ds-close></ds-close>`)

    await new DsClose(page.locator('ds-close')).assertAccessibleName(/^Schliessen$/)
  })

  test('action="remove" names the button "Entfernen" (de)', async ({ page }) => {
    await page.mount(`<ds-close action="remove"></ds-close>`)

    await new DsClose(page.locator('ds-close')).assertAccessibleName(/^Entfernen$/)
  })

  test('subject is appended to the name', async ({ page }) => {
    await page.mount(`<ds-close action="remove" subject="Auto"></ds-close>`)

    await new DsClose(page.locator('ds-close')).assertAccessibleName(/^Entfernen Auto$/)
  })
})
