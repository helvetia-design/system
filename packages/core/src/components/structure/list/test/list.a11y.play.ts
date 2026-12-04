import { expect, test } from '@helvetia-design/playwright'

test.describe('ordered list with step badges', () => {
  const STEPS = `
    <ds-list ordered>
      <ds-item label="Personal data"><ds-badge color="done" slot="icon" label="Step 1, completed"></ds-badge></ds-item>
      <ds-item label="Vehicle"><ds-badge color="info" slot="icon" value="2"></ds-badge></ds-item>
      <ds-item label="Payment"><ds-badge color="invalid" slot="icon" icon="alert-triangle" label="Step 3, invalid"></ds-badge></ds-item>
      <ds-item label="Summary" disabled><ds-badge color="disabled" slot="icon" value="4"></ds-badge></ds-item>
    </ds-list>`

  test('axe', async ({ page, a11y }) => {
    await page.mount(STEPS)
    await a11y('ds-list')
  })

  test('list semantics kept; done/invalid steps state their label', async ({ page }) => {
    await page.mount(STEPS)
    const items = page.getByRole('listitem')

    await expect(page.getByRole('list')).toBeVisible()
    await expect(items).toHaveCount(4)
    await expect(items.nth(0)).toContainText('Step 1, completed')
    await expect(items.nth(2)).toContainText('Step 3, invalid')
  })

  test('step badges are base (32px)', async ({ page }) => {
    await page.mount(STEPS)
    const box = await page.locator('ds-badge').nth(1).boundingBox()
    expect(Math.round(box!.height)).toBe(32)
  })

  test('no missing-label warning on list steps', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await page.mount(STEPS)
    await expect(page.locator('ds-badge').first()).toBeVisible()

    expect(warnings.filter(w => w.includes('[ds-badge]'))).toEqual([])
  })
})
