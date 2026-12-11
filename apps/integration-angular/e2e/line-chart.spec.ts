import { expect, test } from '@playwright/test'

test('ds-line-chart renders its series and dsSelect from the legend updates Angular state', async ({ page }) => {
  await page.goto('/')

  const chart = page.getByTestId('line-chart')
  await expect(chart.locator('path.ds-line-chart__line')).toHaveCount(2)

  await expect(page.getByTestId('chart-selection')).toHaveText('Chart selection: none')
  await chart.locator('[part="legend-item"]', { hasText: 'Costs' }).click()

  await expect(page.getByTestId('chart-selection')).toHaveText('Chart selection: Costs')
})
