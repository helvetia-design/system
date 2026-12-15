import { expect, test } from '@helvetia-design/playwright'

test('default', async ({ page, a11y }) => {
  await page.mount(`<ds-input label="Label" description="Description"></ds-input>`)
  await a11y('ds-input')
})

test('with placeholder', async ({ page, a11y }) => {
  await page.mount(`<ds-input label="Label" placeholder="Placeholder"></ds-input>`)
  await a11y('ds-input')
})

test('with value', async ({ page, a11y }) => {
  await page.mount(`<ds-input label="Label" value="Value"></ds-input>`)
  await a11y('ds-input')
})

test('disabled', async ({ page, a11y }) => {
  await page.mount(`<ds-input label="Label" value="Value" disabled></ds-input>`)
  await a11y('ds-input')
})

test('invalid', async ({ page, a11y }) => {
  await page.mount(`<ds-input label="Label" value="Value" invalid invalid-text="Validation Error"></ds-input>`)
  await a11y('ds-input')
})

test('success', async ({ page, a11y }) => {
  await page.mount(`<ds-input label="Label" value="Value" color="success"></ds-input>`)
  await a11y('ds-input')
})

test('warning', async ({ page, a11y }) => {
  await page.mount(`<ds-input label="Label" value="Value" color="warning"></ds-input>`)
  await a11y('ds-input')
})

test.describe('semantics', () => {
  test('label is the accessible name, description is the accessible description (1.3.1, 3.3.2)', async ({ page }) => {
    await page.mount(`<ds-input label="Email" description="We never share it"></ds-input>`)
    const input = page.getByRole('textbox', { name: 'Email' })
    await expect(input).toHaveCount(1)
    await expect(input).toHaveAccessibleDescription('We never share it')
    await expect(input).toHaveAttribute('aria-invalid', 'false')
  })

  test('invalid exposes aria-invalid and the error text as description (3.3.1)', async ({ page }) => {
    await page.mount(
      `<ds-input label="Email" description="Help" invalid invalid-text="Enter a valid email"></ds-input>`,
    )
    const input = page.getByRole('textbox', { name: 'Email' })
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAccessibleDescription('Enter a valid email')
    await expect(page.locator('ds-input').getByRole('alert')).toHaveText('Enter a valid email')
  })

  test('invalid without error text shows no alert (4.1.3)', async ({ page }) => {
    await page.mount(`<ds-input label="Email" description="Help" invalid></ds-input>`)
    await expect(page.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true')
    await expect(page.locator('ds-input').getByRole('alert')).toHaveCount(0)
    await expect(page.locator('ds-input #description ds-icon[name="alert"]')).toHaveCount(0)
  })

  test('slotted invalid text gets the alert icon and role alert (3.3.1, 4.1.3)', async ({ page, a11y }) => {
    await page.mount(`<ds-input label="Email" invalid><span slot="invalid-text">Enter a valid email</span></ds-input>`)
    const input = page.getByRole('textbox', { name: 'Email' })
    await expect(input).toHaveAttribute('aria-invalid', 'true')
    await expect(input).toHaveAccessibleDescription('Enter a valid email')
    await expect(page.locator('ds-input').getByRole('alert')).toHaveCount(1)
    await expect(page.locator('ds-input #description ds-icon[name="alert"]')).toHaveCount(1)
    await a11y('ds-input')
  })
})

test.describe('keyboard', () => {
  test('Tab focuses the native input and changes the container border (2.4.7)', async ({ page }) => {
    await page.mount(`<button id="before">Before</button><ds-input label="Email"></ds-input>`)
    const container = page.locator('ds-input #container')
    const border = () => container.evaluate(el => getComputedStyle(el).borderTopColor)

    await page.locator('#before').focus()
    const idle = await border()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('textbox', { name: 'Email' })).toBeFocused()
    expect(await border()).not.toBe(idle)
  })
})
