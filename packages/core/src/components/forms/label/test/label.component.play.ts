import { DsLabel, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-label>My Label</ds-label>
    `)

    const dsLabel = new DsLabel(page.locator('ds-label'))

    await dsLabel.assertToBeVisible()
    await dsLabel.assertToContainText('My Label')
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-label required="false">Label</ds-label>`)
    const label = new DsLabel(page.locator('ds-label'))

    await expect(label.el).toHaveJSProperty('required', false)
  })
})

test.describe('optional suffix', () => {
  test('should append the localized optional suffix when required is false', async ({ page }) => {
    await page.mount(`<ds-root language="fr"><ds-label required="false">Prénom</ds-label></ds-root>`)
    const label = new DsLabel(page.locator('ds-label'))

    await expect(label.el.locator('label')).toHaveText('(optionnel)')
  })

  test('should not append the optional suffix when required', async ({ page }) => {
    await page.mount(`<ds-root language="fr"><ds-label>Prénom</ds-label></ds-root>`)
    const label = new DsLabel(page.locator('ds-label'))

    await expect(label.el.locator('label')).toHaveText('')
  })
})

test.describe('state classes', () => {
  test('should toggle is-invalid with the invalid property', async ({ page }) => {
    await page.mount(`<ds-label>Label</ds-label>`)
    const label = new DsLabel(page.locator('ds-label'))

    await expect(label.el).not.toHaveClass(/is-invalid/)
    await label.el.evaluate((el: HTMLDsLabelElement) => (el.invalid = true))
    await page.waitForChanges()
    await expect(label.el).toHaveClass(/is-invalid/)
  })
})

test.describe('html-for', () => {
  test('should set the for attribute of the inner label', async ({ page }) => {
    await page.mount(`<ds-label html-for="my-input">Label</ds-label>`)
    const label = new DsLabel(page.locator('ds-label'))

    await expect(label.el.locator('label')).toHaveAttribute('for', 'my-input')
  })
})
