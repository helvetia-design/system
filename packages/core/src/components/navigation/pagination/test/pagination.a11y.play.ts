import { expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-pagination page-range="2" total-pages="20" value="2"></ds-pagination>`)
  await a11y('ds-pagination')
})

test('disabled', async ({ page, a11y }) => {
  await page.mount(`<ds-pagination page-range="2" total-pages="20" value="2" disabled></ds-pagination>`)
  await a11y('ds-pagination')
})

test('size sm', async ({ page, a11y }) => {
  await page.mount(`<ds-pagination page-range="2" total-pages="20" value="2" size="sm"></ds-pagination>`)
  await a11y('ds-pagination')
})

test('align start', async ({ page, a11y }) => {
  await page.mount(`<ds-pagination page-range="2" total-pages="20" value="2" align="start"></ds-pagination>`)
  await a11y('ds-pagination')
})

test('align end', async ({ page, a11y }) => {
  await page.mount(`<ds-pagination page-range="2" total-pages="20" value="2" align="end"></ds-pagination>`)
  await a11y('ds-pagination')
})

test('dots', async ({ page, a11y }) => {
  await page.mount(`<ds-pagination page-range="2" total-pages="3" value="1" variant="dots"></ds-pagination>`)
  await a11y('ds-pagination')
})

test('dots-with-text', async ({ page, a11y }) => {
  await page.mount(`<ds-pagination page-range="2" total-pages="20" value="1" variant="dots"></ds-pagination>`)
  await a11y('ds-pagination')
})

test('keeps focus on next when the last page is reached by keyboard', async ({ page }) => {
  await page.mount(`<ds-pagination total-pages="3" value="2"></ds-pagination>`)
  const next = page.locator('ds-pagination #next')

  await next.focus()
  await page.keyboard.press('Enter')

  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await expect(next).toBeFocused()
})

test('keeps focus on previous when the first page is reached by keyboard', async ({ page }) => {
  await page.mount(`<ds-pagination total-pages="3" value="2"></ds-pagination>`)
  const previous = page.locator('ds-pagination #previous')
  const changeSpy = await page.locator('ds-pagination').spyOnEvent('dsChange')

  await previous.focus()
  await page.keyboard.press('Enter')
  await expect(previous).toHaveAttribute('aria-disabled', 'true')
  await expect(previous).toBeFocused()

  // a second activation at the bound must do nothing
  await page.keyboard.press('Enter')
  await expect(changeSpy).toHaveReceivedEventTimes(1)
})

test('announces the counter of the dots variant as a status', async ({ page }) => {
  await page.mount(`<ds-pagination variant="dots" value="3" total-pages="10"></ds-pagination>`)
  const status = page.locator('ds-pagination').getByRole('status')

  await expect(status).toHaveText(/3 von 10/)
  await page.locator('ds-pagination #next').click()
  await expect(status).toHaveText(/4 von 10/)
})

test('marks the last page as current when value is above totalPages', async ({ page }) => {
  await page.mount(`<ds-pagination total-pages="3" value="9"></ds-pagination>`)

  await expect(page.locator('ds-pagination button[part="page"]').last()).toHaveAttribute('aria-current', 'page')
})

test('dots meet the minimum target size', async ({ page }) => {
  await page.mount(`<ds-pagination total-pages="3" value="1" variant="dots"></ds-pagination>`)

  await expectMinTargetSize(page.locator('ds-pagination button.dot').first())
})
