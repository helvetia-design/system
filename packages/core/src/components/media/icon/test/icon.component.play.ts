import { DsIcon, expect, test } from '@helvetia-design/playwright'
import type { Route } from '@playwright/test'

const svgOf = (id: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle id="${id}" cx="12" cy="12" r="10"/></svg>`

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

    const errors: Error[] = []
    page.on('pageerror', error => errors.push(error))
    const response = page.waitForResponse('**/missing-icon.svg')

    await page.mount(`<ds-icon src="/missing-icon.svg"></ds-icon>`)
    expect((await response).status()).toBe(404)
    await page.waitForChanges()

    const dsIcon = new DsIcon(page.locator('ds-icon'))
    await expect(dsIcon.inner).toBeEmpty()
    await expect(dsIcon.inner.locator('svg')).toHaveCount(0)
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
    await page.mount(`<ds-icon></ds-icon>`)
    const dsIcon = new DsIcon(page.locator('ds-icon'))

    await page.locator('ds-icon').evaluate((el: HTMLDsIconElement) => (el.src = '/a.svg'))
    await aRequested
    await page.locator('ds-icon').evaluate((el: HTMLDsIconElement) => (el.src = '/b.svg'))
    await expect(dsIcon.inner.locator('#b')).toBeAttached()
    await releaseA()

    await page.waitForChanges()
    await expect(dsIcon.inner.locator('#b')).toBeAttached()
    await expect(dsIcon.inner.locator('#a')).toHaveCount(0)
  })

  test('waits for the src response before its first render', async ({ page }) => {
    let releaseSlow!: () => Promise<void>
    await page.route('**/slow.svg', (route: Route) => {
      releaseSlow = () => route.fulfill({ contentType: 'image/svg+xml', body: svgOf('slow') })
    })
    await page.mount(`<div id="host"></div>`)

    const readyBeforeResponse = await page.evaluate(async () => {
      const el = document.createElement('ds-icon') as HTMLDsIconElement
      el.src = '/slow.svg'
      document.querySelector('#host')!.append(el)
      const timeout = new Promise<boolean>(resolve => setTimeout(() => resolve(false), 1000))
      return Promise.race([el.componentOnReady().then(() => true), timeout])
    })

    expect(readyBeforeResponse).toBe(false)
    await releaseSlow()
    await expect(page.locator('ds-icon [part="inner"] #slow')).toBeAttached()
  })

  test('clears the svg when src is removed', async ({ page }) => {
    await page.route('**/a.svg', route => route.fulfill({ contentType: 'image/svg+xml', body: svgOf('a') }))
    await page.mount(`<ds-icon src="/a.svg"></ds-icon>`)
    const dsIcon = new DsIcon(page.locator('ds-icon'))
    await expect(dsIcon.inner.locator('#a')).toBeAttached()

    await page.locator('ds-icon').evaluate((el: HTMLDsIconElement) => (el.src = ''))

    await expect(dsIcon.inner.locator('svg')).toHaveCount(0)
  })

  test('clears the svg when svg is removed', async ({ page }) => {
    await page.mount(`<ds-icon></ds-icon>`)
    const dsIcon = new DsIcon(page.locator('ds-icon'))
    await page.locator('ds-icon').evaluate((el: HTMLDsIconElement, svg: string) => (el.svg = svg), svgOf('inline'))
    await expect(dsIcon.inner.locator('#inline')).toBeAttached()

    await page.locator('ds-icon').evaluate((el: HTMLDsIconElement) => (el.svg = ''))

    await expect(dsIcon.inner.locator('svg')).toHaveCount(0)
  })
})

test.describe('accessible name', () => {
  test('is hidden from assistive technology by default', async ({ page }) => {
    await page.mount(`<ds-icon name="plus"></ds-icon>`)

    await expect(page.locator('ds-icon')).toHaveAttribute('aria-hidden', 'true')
  })

  test('is exposed as a named image when a11yLabel is set', async ({ page }) => {
    await page.mount(`<ds-icon name="alert-triangle" a-1-1y-label="Warning"></ds-icon>`)

    await expect(page.locator('ds-icon')).toHaveRole('img')
    await expect(page.locator('ds-icon')).toHaveAccessibleName('Warning')
    await expect(page.locator('ds-icon')).not.toHaveAttribute('aria-hidden')
  })

  test('is hidden again when a11yLabel is cleared', async ({ page }) => {
    await page.mount(`<ds-icon a-1-1y-label="Warning"></ds-icon>`)
    const host = page.locator('ds-icon')
    await expect(host).toHaveRole('img')

    await host.evaluate((el: HTMLDsIconElement) => (el.a11yLabel = ''))

    await expect(host).toHaveAttribute('aria-hidden', 'true')
    await expect(host).not.toHaveAttribute('role')
    await expect(host).not.toHaveAttribute('aria-label')
  })

  test('stays hidden when a11yLabel is only whitespace', async ({ page }) => {
    await page.mount(`<ds-icon a-1-1y-label="  "></ds-icon>`)
    const host = page.locator('ds-icon')

    await expect(host).toHaveAttribute('aria-hidden', 'true')
    await expect(host).not.toHaveAttribute('role')
  })
})
