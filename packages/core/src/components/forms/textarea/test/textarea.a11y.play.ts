import { expect, test } from '@helvetia-design/playwright'

test('default', async ({ page, a11y }) => {
  await page.mount(`<ds-textarea label="Label" description="Description"></ds-textarea>`)
  await a11y('ds-textarea')
})

test('with placeholder', async ({ page, a11y }) => {
  await page.mount(`<ds-textarea label="Label" placeholder="Placeholder"></ds-textarea>`)
  await a11y('ds-textarea')
})

test('with value', async ({ page, a11y }) => {
  await page.mount(`<ds-textarea label="Label" value="Value"></ds-textarea>`)
  await a11y('ds-textarea')
})

test('disabled', async ({ page, a11y }) => {
  await page.mount(`<ds-textarea label="Label" value="Value" disabled></ds-textarea>`)
  await a11y('ds-textarea')
})

test('invalid', async ({ page, a11y }) => {
  await page.mount(`<ds-textarea label="Label" value="Value" invalid invalid-text="Validation Error"></ds-textarea>`)
  await a11y('ds-textarea')
})

test('success', async ({ page, a11y }) => {
  await page.mount(`<ds-textarea label="Label" value="Value" color="success"></ds-textarea>`)
  await a11y('ds-textarea')
})

test('warning', async ({ page, a11y }) => {
  await page.mount(`<ds-textarea label="Label" value="Value" color="warning"></ds-textarea>`)
  await a11y('ds-textarea')
})

test('slotted invalid text gets the alert icon and role alert (3.3.1, 4.1.3)', async ({ page }) => {
  await page.mount(`<ds-textarea label="Note" invalid><span slot="invalid-text">Too short</span></ds-textarea>`)
  await expect(page.getByRole('textbox', { name: 'Note' })).toHaveAccessibleDescription('Too short')
  await expect(page.locator('ds-textarea').getByRole('alert')).toHaveCount(1)
  await expect(page.locator('ds-textarea #description ds-icon[name="alert"]')).toHaveCount(1)
})
