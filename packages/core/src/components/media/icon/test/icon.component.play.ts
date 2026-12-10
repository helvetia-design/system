import type { Locator } from '@playwright/test'
import {
  DsIcon,
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  test,
} from '@helvetia-design/playwright'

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

  test('clears the svg when the name is removed', async ({ page }) => {
    await page.mount(`<ds-icon name="plus"></ds-icon>`)
    const inner = page.locator('ds-icon').locator('[part="inner"]')
    await expect(inner.locator('svg')).toBeAttached()

    await page.locator('ds-icon').evaluate((el: HTMLDsIconElement) => (el.name = ''))

    await expect(inner.locator('svg')).not.toBeAttached()
  })

  test('clears the svg when the name changes to an unknown icon', async ({ page }) => {
    await page.mount(`<ds-icon name="plus"></ds-icon>`)
    const inner = page.locator('ds-icon').locator('[part="inner"]')
    await expect(inner.locator('svg')).toBeAttached()

    await page.locator('ds-icon').evaluate((el: HTMLDsIconElement) => (el.name = 'does-not-exist'))

    await expect(inner.locator('svg')).not.toBeAttached()
  })

  test('keeps the fetched src svg across re-renders', async ({ page }) => {
    const svgBody = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>'
    await page.route('**/test-brand-icon.svg', async route => {
      await route.fulfill({ contentType: 'image/svg+xml', body: svgBody })
    })

    await page.mount(`<ds-icon src="/test-brand-icon.svg"></ds-icon>`)
    const inner = page.locator('ds-icon').locator('[part="inner"]')
    await expect(inner.locator('circle')).toBeAttached()

    await page.locator('ds-icon').evaluate((el: HTMLDsIconElement) => (el.color = 'danger'))

    await expect(page.locator('ds-icon')).toHaveClass(/\bis-danger\b/)
    await expect(inner.locator('circle')).toBeAttached()
  })

  test.describe('src', () => {
    const svgBody = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>'

    test('shows the fetched src svg again when a name override is cleared', async ({ page }) => {
      await page.route('**/test-brand-icon.svg', route =>
        route.fulfill({ contentType: 'image/svg+xml', body: svgBody }),
      )
      await page.mount(`<ds-icon src="/test-brand-icon.svg"></ds-icon>`)
      const icon = page.locator('ds-icon')
      const inner = icon.locator('[part="inner"]')
      await expect(inner.locator('circle')).toBeAttached()

      await icon.evaluate((el: HTMLDsIconElement) => (el.name = 'plus'))
      await expect(inner.locator('circle')).not.toBeAttached()
      await expect(inner.locator('svg')).toBeAttached()

      await icon.evaluate((el: HTMLDsIconElement) => (el.name = ''))
      await expect(inner.locator('circle')).toBeAttached()
    })

    test('clears the svg when src is removed', async ({ page }) => {
      await page.route('**/test-brand-icon.svg', route =>
        route.fulfill({ contentType: 'image/svg+xml', body: svgBody }),
      )
      await page.mount(`<ds-icon src="/test-brand-icon.svg"></ds-icon>`)
      const icon = page.locator('ds-icon')
      const inner = icon.locator('[part="inner"]')
      await expect(inner.locator('circle')).toBeAttached()

      await icon.evaluate((el: HTMLDsIconElement) => (el.src = ''))

      await expect(inner.locator('svg')).not.toBeAttached()
    })

    test('ignores a pending fetch when src is cleared before it resolves', async ({ page }) => {
      let release!: () => void
      const released = new Promise<void>(resolve => (release = resolve))
      let requested!: () => void
      const wasRequested = new Promise<void>(resolve => (requested = resolve))
      await page.route('**/slow-icon.svg', async route => {
        requested()
        await released
        await route.fulfill({ contentType: 'image/svg+xml', body: svgBody })
      })
      await page.mount(`<div id="host"></div>`)
      await page.evaluate(() => {
        document.querySelector('#host')!.innerHTML = '<ds-icon id="target" src="/slow-icon.svg"></ds-icon>'
      })
      await wasRequested
      const icon = page.locator('#target')

      await icon.evaluate((el: HTMLDsIconElement) => (el.src = ''))
      release()
      await page.evaluate(() => {
        document
          .querySelector('#host')!
          .insertAdjacentHTML('beforeend', '<ds-icon id="control" src="/slow-icon.svg"></ds-icon>')
      })
      await expect(page.locator('#control [part="inner"] circle')).toBeAttached()

      await expect(icon.locator('[part="inner"] svg')).not.toBeAttached()
    })

    test('shows the latest src when an earlier fetch resolves after it', async ({ page }) => {
      let release!: () => void
      const released = new Promise<void>(resolve => (release = resolve))
      let requested!: () => void
      const wasRequested = new Promise<void>(resolve => (requested = resolve))
      await page.route('**/slow-icon.svg', async route => {
        requested()
        await released
        await route.fulfill({ contentType: 'image/svg+xml', body: svgBody })
      })
      await page.route('**/fast-icon.svg', route =>
        route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24"/></svg>',
        }),
      )
      await page.mount(`<div id="host"></div>`)
      await page.evaluate(() => {
        document.querySelector('#host')!.innerHTML = '<ds-icon id="target" src="/slow-icon.svg"></ds-icon>'
      })
      await wasRequested
      const inner = page.locator('#target [part="inner"]')

      await page.locator('#target').evaluate((el: HTMLDsIconElement) => (el.src = '/fast-icon.svg'))
      await expect(inner.locator('rect')).toBeAttached()
      release()
      await page.evaluate(() => {
        document
          .querySelector('#host')!
          .insertAdjacentHTML('beforeend', '<ds-icon id="control" src="/slow-icon.svg"></ds-icon>')
      })
      await expect(page.locator('#control [part="inner"] circle')).toBeAttached()

      await expect(inner.locator('circle')).not.toBeAttached()
      await expect(inner.locator('rect')).toBeAttached()
    })
  })
})

test.describe('inverted surface', () => {
  const CASES: [string, string, string][] = [
    ['base', `<ds-icon id="auto" name="edit"></ds-icon>`, `<ds-icon id="ref" name="edit" inverted></ds-icon>`],
    [
      'color',
      `<ds-icon id="auto" name="edit" color="success"></ds-icon>`,
      `<ds-icon id="ref" name="edit" color="success" inverted></ds-icon>`,
    ],
    [
      'invalid',
      `<ds-icon id="auto" name="edit" invalid></ds-icon>`,
      `<ds-icon id="ref" name="edit" invalid inverted></ds-icon>`,
    ],
  ]

  for (const [name, auto, ref] of CASES) {
    test(`should look as inverted inside a dark surface: ${name}`, async ({ page }) => {
      await page.mount(
        `<div style="--ds-surface: inverted">${auto}</div>${ref}<div id="plain-box">${auto.replace('id="auto"', 'id="plain"')}</div>`,
      )

      await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), ['--_icon-color'])
    })
  }

  test('should keep its default look outside a dark surface', async ({ page }) => {
    await page.mount(
      `<div id="plain-box"><ds-icon id="plain" name="edit"></ds-icon></div><ds-icon id="ref" name="edit" inverted></ds-icon>`,
    )

    await expectDifferentComputedStyle(page.locator('#plain'), page.locator('#ref'), ['--_icon-color'])
  })
})

test('should use the inverted danger color when invalid inside a dark surface', async ({ page }) => {
  await page.mount(`
    <div style="--ds-surface: inverted"><ds-icon id="auto" name="edit" invalid></ds-icon></div>
    <ds-icon id="ref" name="edit" invalid inverted></ds-icon>
  `)
  const token = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--ds-icon-color-inverted-danger').trim(),
  )

  await expect
    .poll(() => page.locator('#auto').evaluate(n => getComputedStyle(n).getPropertyValue('--_icon-color').trim()))
    .toBe(token)
  await expect
    .poll(() => page.locator('#ref').evaluate(n => getComputedStyle(n).getPropertyValue('--_icon-color').trim()))
    .toBe(token)
})
