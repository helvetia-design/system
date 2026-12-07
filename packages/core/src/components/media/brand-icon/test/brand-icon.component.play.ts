import type { Locator } from '@playwright/test'
import { DsBrandIcon, expect, test } from '@helvetia-design/playwright'

const boxSize = async (el: Locator) => {
  const box = await el.boundingBox()
  return { width: box?.width ?? 0, height: box?.height ?? 0 }
}

test.describe('component', () => {
  test('renders SVG fetched from src URL', async ({ page }) => {
    const svgBody = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>'

    await page.route('**/test-brand-icon.svg', async route => {
      await route.fulfill({ contentType: 'image/svg+xml', body: svgBody })
    })

    await page.mount(`<ds-brand-icon src="/test-brand-icon.svg"></ds-brand-icon>`)
    const dsBrandIcon = new DsBrandIcon(page.locator('ds-brand-icon'))
    await dsBrandIcon.assertToBeVisible()

    await expect(dsBrandIcon.inner.locator('circle')).toBeVisible()
  })

  test('renders nothing when src fetch fails', async ({ page }) => {
    await page.route('**/missing-icon.svg', async route => {
      await route.fulfill({ status: 404, body: 'Not Found' })
    })

    await page.mount(`<ds-brand-icon src="/missing-icon.svg"></ds-brand-icon>`)
    // eslint-disable-next-line playwright/no-networkidle
    await page.waitForLoadState('networkidle')
    const dsBrandIcon = new DsBrandIcon(page.locator('ds-brand-icon'))
    await expect(dsBrandIcon.inner).toBeEmpty()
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
        `<ds-brand-icon size="${size}" src="/slow-icon.svg"></ds-brand-icon><ds-brand-icon size="${size}" src="/missing-icon.svg"></ds-brand-icon>`,
      )
      const loading = page.locator('ds-brand-icon').first()
      const failed = page.locator('ds-brand-icon').last()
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
