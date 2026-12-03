import { DsNotification, expect, test } from '@helvetia-design/playwright'
import type { Locator } from '@playwright/test'

// The close label is localized (de: "Schliessen"), so read the real accessible name instead of matching /close/.
const accessibleName = async (button: Locator) => (await button.ariaSnapshot()).match(/button "(.+?)"/)![1]
const count = (text: string, part: string) => text.split(part).length - 1

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-notification heading="Heading">Your changes have been saved.</ds-notification>`)
  await a11y('ds-notification')
})

test.describe('colors', () => {
  const COLORS = [
    'default',
    'info',
    'success',
    'warning',
    'danger',
    'outline-default',
    'outline-purple',
    'outline-green',
    'outline-yellow',
    'outline-red',
  ] as const
  COLORS.forEach(color => {
    test(color, async ({ page, a11y }) => {
      await page.mount(
        `<ds-notification color="${color}" heading="Heading">Your changes have been saved.</ds-notification>`,
      )
      await a11y(`ds-notification`)
    })
  })
})

test.describe('live region', () => {
  test('closable status', async ({ page, a11y }) => {
    await page.mount(`<ds-notification closable heading="Heading">Your changes have been saved.</ds-notification>`)
    await a11y('ds-notification')
  })

  test('closable alert', async ({ page, a11y }) => {
    await page.mount(
      `<ds-notification closable alert heading="Heading">Your changes have been saved.</ds-notification>`,
    )
    await a11y('ds-notification')
  })

  test('heading-level h3', async ({ page, a11y }) => {
    await page.mount(
      `<ds-notification heading="Heading" heading-level="h3">Your changes have been saved.</ds-notification>`,
    )
    await a11y('ds-notification')
  })

  test('alert prop makes the region alert/assertive', async ({ page }) => {
    await page.mount(`<ds-notification closable alert heading="Heading">Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))

    await expect(dsNotification.el).not.toHaveAttribute('role')
    await expect(dsNotification.liveRegion).toHaveCount(1)
    await expect(dsNotification.liveRegion).toHaveAttribute('role', 'alert')
    await expect(dsNotification.liveRegion).toHaveAttribute('aria-live', 'assertive')
  })

  test('close button is outside the region and the tooltip stays hidden (F8)', async ({ page }) => {
    await page.mount(`<ds-notification closable heading="Heading">Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))
    const region = dsNotification.liveRegion
    const closeName = await accessibleName(dsNotification.el.locator('ds-close').getByRole('button'))

    await expect(region).toHaveAttribute('role', 'status')
    const snapshot = await region.ariaSnapshot()
    expect(snapshot).toMatch(/Heading/)
    expect(snapshot).toMatch(/Message/)
    expect(snapshot).not.toContain(closeName)
    await expect(region.getByRole('status')).toHaveCount(0)
    await expect(region.getByRole('alert')).toHaveCount(0)
    await expect(dsNotification.el.locator('ds-close ds-tooltip')).toHaveAttribute('aria-hidden', 'true')
    expect(count(await dsNotification.el.ariaSnapshot(), closeName)).toBe(1)
  })
})
