import { DsSnackbar, expect, test } from '@helvetia-design/playwright'
import type { Locator } from '@playwright/test'

// The close label is localized (de: "Schliessen"), so read the real accessible name instead of matching /close/.
const accessibleName = async (button: Locator) => (await button.ariaSnapshot()).match(/button "(.+?)"/)![1]

test('basic', async ({ page, a11y }) => {
  await page.mount(` <ds-snackbar heading="Information"> Your changes have been saved. </ds-snackbar>`)
  await a11y('ds-snackbar')
})

test.describe('colors', () => {
  const COLORS = ['base', 'danger', 'warning', 'success', 'info'] as const
  COLORS.forEach(color => {
    test(color, async ({ page, a11y }) => {
      await page.mount(
        `<ds-snackbar color="${color}" heading="Information">Your changes have been saved.</ds-snackbar>`,
      )
      await a11y(`ds-snackbar`)
    })
  })
})

test.describe('live region', () => {
  test('closable with action', async ({ page, a11y }) => {
    await page.mount(
      `<ds-snackbar closable action="Undo" heading="Information">Your changes have been saved.</ds-snackbar>`,
    )
    await a11y('ds-snackbar')
  })

  test('region is status/polite and excludes close and action', async ({ page }) => {
    await page.mount(
      `<ds-snackbar closable action="Undo" heading="Information">Your changes have been saved.</ds-snackbar>`,
    )
    const component = new DsSnackbar(page.locator('ds-snackbar'))
    const region = component.liveRegion
    const closeName = await accessibleName(component.el.locator('ds-close').getByRole('button'))

    await expect(component.el).not.toHaveAttribute('role')
    await expect(region).toHaveCount(1)
    await expect(region).toHaveAttribute('role', 'status')
    await expect(region).toHaveAttribute('aria-live', 'polite')
    await expect(region.getByRole('status')).toHaveCount(0)
    await expect(region.getByRole('alert')).toHaveCount(0)
    const snapshot = await region.ariaSnapshot()
    expect(snapshot).toMatch(/Information/)
    expect(snapshot).toMatch(/Your changes have been saved/)
    expect(snapshot).not.toContain(closeName)
    expect(snapshot).not.toMatch(/Undo/)
    await expect(component.el.getByRole('button', { name: closeName })).toHaveCount(1)
    await expect(component.el.getByRole('button', { name: 'Undo' })).toHaveCount(1)
  })
})
