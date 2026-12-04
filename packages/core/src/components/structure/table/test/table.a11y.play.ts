import { expect, test } from '@helvetia-design/playwright'

const VARIANTS = ['basic', 'striped', 'narrow'] as const

test.beforeEach('Setup', async ({ page }) => {
  await page.setupVisualTest(`/components/structure/table/test/table.style.html`)
})

VARIANTS.forEach(variant => {
  test(variant, async ({ a11y }) => {
    await a11y(`[data-testid="${variant}"] table`)
  })
})

test('header cells are exposed as column headers (1.3.1)', async ({ page }) => {
  const table = page.getByTestId('basic').getByRole('table')
  await expect(table.getByRole('columnheader')).toHaveText(['Name', 'Role', 'Status'])
})
