import type { Locator } from '@playwright/test'
import { DsIcon, expect, test } from '@helvetia-design/playwright'

const boxSize = async (el: Locator) => {
  const box = await el.boundingBox()
  return { width: box?.width ?? 0, height: box?.height ?? 0 }
}

test.describe('component', () => {
  test('should be visible', async ({ page }) => {
    await page.mount(`
      <ds-icon name="plus"></ds-icon>
    `)

    const dsIcon = new DsIcon(page.locator('ds-icon'))

    await dsIcon.assertToBeVisible()
  })

  test('renders SVG fetched from src URL', async ({ page }) => {
    const svgBody = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>'

    await page.route('**/test-brand-icon.svg', async route => {
      await route.fulfill({ contentType: 'image/svg+xml', body: svgBody })
    })

    await page.mount(`<ds-icon src="/test-brand-icon.svg"></ds-icon>`)
    const dsIcon = new DsIcon(page.locator('ds-icon'))
    await dsIcon.assertToBeVisible()
    await expect(page.locator('ds-icon')).not.toHaveClass(/is-filled/)

    const inner = page.locator('ds-icon').locator('[part="inner"]')
    await expect(inner.locator('circle')).toBeVisible()
  })

  test('renders nothing when src fetch fails', async ({ page }) => {
    await page.route('**/missing-icon.svg', async route => {
      await route.fulfill({ status: 404, body: 'Not Found' })
    })

    await page.mount(`<ds-icon src="/missing-icon.svg"></ds-icon>`)
    // eslint-disable-next-line playwright/no-networkidle
    await page.waitForLoadState('networkidle')
    const inner = page.locator('ds-icon').locator('[part="inner"]')
    await expect(inner).toBeEmpty()
  })

  for (const size of ['sm', 'lg']) {
    test(`keeps its box while the src is loading or failed (size ${size})`, async ({ page }) => {
      const svgBody =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>'
      let release!: () => void
      const gate = new Promise<void>(resolve => (release = resolve))
      await page.route('**/slow-icon.svg', async route => {
        await gate
        await route.fulfill({ contentType: 'image/svg+xml', body: svgBody })
      })
      await page.route('**/missing-icon.svg', route => route.fulfill({ status: 404, body: 'Not Found' }))

      // mount waits for hydration, which waits for the held fetch, so measure while it is pending
      const mounting = page.mount(
        `<ds-icon size="${size}" src="/slow-icon.svg"></ds-icon><ds-icon size="${size}" src="/missing-icon.svg"></ds-icon>`,
      )
      const loading = page.locator('ds-icon').first()
      const failed = page.locator('ds-icon').last()
      await expect.poll(async () => (await loading.boundingBox())?.width).toBeGreaterThan(0)
      const empty = await boxSize(loading)
      await expect(failed.locator('[part="inner"]')).toBeEmpty()
      release()
      await mounting
      await expect(loading.locator('circle')).toBeVisible()

      expect(empty.width).toBeGreaterThan(0)
      expect(await boxSize(loading)).toEqual(empty)
      expect(await boxSize(failed)).toEqual(empty)
    })
  }
})
