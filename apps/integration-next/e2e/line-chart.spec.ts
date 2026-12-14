import { expect, test } from '@playwright/test'
import { collectPageErrors } from './collect-page-errors'

test('server component writes array props as JSON attributes', async ({ request }) => {
  const response = await request.get('/chart')
  expect(response.ok()).toBeTruthy()

  const html = await response.text()
  expect(html).toMatch(/<ds-line-chart[^>]*\sdata="\[\{&quot;name&quot;:&quot;Revenue&quot;/)
  expect(html).toMatch(/<ds-line-chart[^>]*\sview="\[640,320\]"/)
})

test('server component chart keeps its data after hydration', async ({ page }) => {
  const errors = collectPageErrors(page)

  await page.goto('/chart')

  const chart = page.getByTestId('line-chart')
  await expect(chart.getByRole('button', { name: /Revenue/ })).toBeVisible()
  await expect(chart.getByRole('button', { name: /Costs/ })).toBeVisible()
  await expect(chart.locator('.ds-line-chart__summary')).not.toHaveText(/Keine Daten|No data/)
  expect(errors).toEqual([])
})
