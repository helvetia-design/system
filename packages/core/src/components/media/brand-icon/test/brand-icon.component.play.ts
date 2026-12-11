import type { Locator } from '@playwright/test'
import { DsBrandIcon, expect, test } from '@helvetia-design/playwright'
import type { Route } from '@playwright/test'

const svgOf = (id: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle id="${id}" cx="12" cy="12" r="10"/></svg>`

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

    const errors: Error[] = []
    page.on('pageerror', error => errors.push(error))
    const response = page.waitForResponse('**/missing-icon.svg')

    await page.mount(`<ds-brand-icon src="/missing-icon.svg"></ds-brand-icon>`)
    expect((await response).status()).toBe(404)
    await page.waitForChanges()

    const dsBrandIcon = new DsBrandIcon(page.locator('ds-brand-icon'))
    await expect(dsBrandIcon.inner).toBeEmpty()
    await expect(dsBrandIcon.inner.locator('svg')).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test('shows the svg of the current src when an older src responds last', async ({ page }) => {
    let releaseA!: () => Promise<void>
    let markRequested!: () => void
    const aRequested = new Promise<void>(resolve => (markRequested = resolve))
    await page.route('**/a.svg', (route: Route) => {
      releaseA = () => route.fulfill({ contentType: 'image/svg+xml', body: svgOf('a') })
      markRequested()
    })
    await page.route('**/b.svg', route => route.fulfill({ contentType: 'image/svg+xml', body: svgOf('b') }))
    await page.mount(`<ds-brand-icon></ds-brand-icon>`)
    const dsBrandIcon = new DsBrandIcon(page.locator('ds-brand-icon'))

    await page.locator('ds-brand-icon').evaluate((el: HTMLDsBrandIconElement) => (el.src = '/a.svg'))
    await aRequested
    await page.locator('ds-brand-icon').evaluate((el: HTMLDsBrandIconElement) => (el.src = '/b.svg'))
    await expect(dsBrandIcon.inner.locator('#b')).toBeAttached()
    await releaseA()

    await page.waitForChanges()
    await expect(dsBrandIcon.inner.locator('#b')).toBeAttached()
    await expect(dsBrandIcon.inner.locator('#a')).toHaveCount(0)
  })

  test('clears the svg when src is removed', async ({ page }) => {
    await page.route('**/a.svg', route => route.fulfill({ contentType: 'image/svg+xml', body: svgOf('a') }))
    await page.mount(`<ds-brand-icon src="/a.svg"></ds-brand-icon>`)
    const dsBrandIcon = new DsBrandIcon(page.locator('ds-brand-icon'))
    await expect(dsBrandIcon.inner.locator('#a')).toBeAttached()

    await page.locator('ds-brand-icon').evaluate((el: HTMLDsBrandIconElement) => (el.src = ''))

    await expect(dsBrandIcon.inner.locator('svg')).toHaveCount(0)
  })

  test('clears the svg when svg is removed', async ({ page }) => {
    await page.mount(`<ds-brand-icon></ds-brand-icon>`)
    const dsBrandIcon = new DsBrandIcon(page.locator('ds-brand-icon'))
    await page
      .locator('ds-brand-icon')
      .evaluate((el: HTMLDsBrandIconElement, svg: string) => (el.svg = svg), svgOf('inline'))
    await expect(dsBrandIcon.inner.locator('#inline')).toBeAttached()

    await page.locator('ds-brand-icon').evaluate((el: HTMLDsBrandIconElement) => (el.svg = ''))

    await expect(dsBrandIcon.inner.locator('svg')).toHaveCount(0)
  })
})

test.describe('accessible name', () => {
  test('is hidden from assistive technology by default', async ({ page }) => {
    await page.mount(`<ds-brand-icon svg='${svgOf('default')}'></ds-brand-icon>`)

    await expect(page.locator('ds-brand-icon')).toHaveAttribute('aria-hidden', 'true')
  })

  test('is exposed as a named image when a11yLabel is set', async ({ page }) => {
    await page.mount(`<ds-brand-icon svg='${svgOf('labelled')}' a-1-1y-label="Car insurance"></ds-brand-icon>`)

    await expect(page.locator('ds-brand-icon')).toHaveRole('img')
    await expect(page.locator('ds-brand-icon')).toHaveAccessibleName('Car insurance')
    await expect(page.locator('ds-brand-icon')).not.toHaveAttribute('aria-hidden')
  })

  test('is hidden again when a11yLabel is cleared', async ({ page }) => {
    await page.mount(`<ds-brand-icon a-1-1y-label="Warning"></ds-brand-icon>`)
    const host = page.locator('ds-brand-icon')
    await expect(host).toHaveRole('img')

    await host.evaluate((el: HTMLDsBrandIconElement) => (el.a11yLabel = ''))

    await expect(host).toHaveAttribute('aria-hidden', 'true')
    await expect(host).not.toHaveAttribute('role')
    await expect(host).not.toHaveAttribute('aria-label')
  })

  test('stays hidden when a11yLabel is only whitespace', async ({ page }) => {
    await page.mount(`<ds-brand-icon a-1-1y-label="  "></ds-brand-icon>`)
    const host = page.locator('ds-brand-icon')

    await expect(host).toHaveAttribute('aria-hidden', 'true')
    await expect(host).not.toHaveAttribute('role')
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

      // the client renders without waiting for the held fetch, so measure while it is pending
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
