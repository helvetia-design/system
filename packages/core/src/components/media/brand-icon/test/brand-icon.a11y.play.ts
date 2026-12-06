import { test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-brand-icon tile color="green"></ds-brand-icon>`)
  await a11y('ds-brand-icon')
})

test('labelled', async ({ page, a11y }) => {
  await page.mount(`<ds-brand-icon tile color="green" a-1-1y-label="Car insurance"></ds-brand-icon>`)
  await a11y('ds-brand-icon')
})
