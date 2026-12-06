import { test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-icon name="check"></ds-icon>`)
  await a11y('ds-icon')
})

test('labelled', async ({ page, a11y }) => {
  await page.mount(`<ds-icon name="alert-triangle" a-1-1y-label="Warning"></ds-icon>`)
  await a11y('ds-icon')
})
