import { DsToast, expect, test } from '@helvetia-design/playwright'
import type { Locator } from '@playwright/test'

// The close label is localized (de: "Schliessen"), so read the real accessible name instead of matching /close/.
const accessibleName = async (button: Locator) => (await button.ariaSnapshot()).match(/button "(.+?)"/)![1]
const count = (text: string, part: string) => text.split(part).length - 1

test('basic', async ({ page, a11y }) => {
  await page.mount(` <ds-toast heading="Information"> Your changes have been saved. </ds-toast>`)
  await a11y('ds-toast')
})

test.describe('colors', () => {
  const COLORS = ['base', 'danger', 'warning', 'success', 'info'] as const
  COLORS.forEach(color => {
    test(color, async ({ page, a11y }) => {
      await page.mount(`<ds-toast color="${color}" heading="Information">Your changes have been saved.</ds-toast>`)
      await a11y(`ds-toast`)
    })
  })
})

test.describe('live region', () => {
  test('closable with action', async ({ page, a11y }) => {
    await page.mount(`<ds-toast closable action="Undo" heading="Information">Your changes have been saved.</ds-toast>`)
    await a11y('ds-toast')
  })

  test('region is alert/assertive and excludes close and action', async ({ page }) => {
    await page.mount(`<ds-toast closable action="Undo" heading="Information">Your changes have been saved.</ds-toast>`)
    const component = new DsToast(page.locator('ds-toast'))
    const region = component.liveRegion
    const closeName = await accessibleName(component.el.locator('ds-close').getByRole('button'))

    await expect(component.el).not.toHaveAttribute('role')
    await expect(region).toHaveCount(1)
    await expect(region).toHaveAttribute('role', 'alert')
    await expect(region).toHaveAttribute('aria-live', 'assertive')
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

  test('close tooltip stays hidden (F8)', async ({ page }) => {
    await page.mount(`<ds-toast closable heading="Information">Your changes have been saved.</ds-toast>`)
    const component = new DsToast(page.locator('ds-toast'))
    const closeName = await accessibleName(component.el.locator('ds-close').getByRole('button'))

    await expect(component.el.locator('ds-close ds-tooltip')).toHaveAttribute('aria-hidden', 'true')
    expect(count(await component.el.ariaSnapshot(), closeName)).toBe(1)
  })
})
