import { expect, test, type Page } from '@playwright/test'
import { ssrSerializeShadowRoot } from '@helvetia-design/core/ssr'

// Mixed scoped mode: only the listed tags may keep a declarative shadow root.
const dsdTags = (html: string) => [...html.matchAll(/<(ds-[a-z-]+)[^>]*>\s*<template shadowrootmode/g)].map(m => m[1])
const SHADOW_DOM_TAGS: readonly string[] = ssrSerializeShadowRoot['declarative-shadow-dom'] ?? []

test('server response is fully rendered HTML before any JS runs', async ({ request }) => {
  const response = await request.get('/')
  expect(response.ok()).toBeTruthy()

  const html = await response.text()
  expect(html).toContain('shadowrootmode')
  expect(html).toContain('Hello World')
  expect(html).toMatch(/<ds-button[\s>]/)
  expect(html).toMatch(/<ds-input[\s>]/)
  expect(html).toMatch(/<ds-checkbox[\s>]/)
})

test('page hydrates in the browser without console errors', async ({ page }) => {
  const errors: string[] = []
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', error => errors.push(error.message))

  await page.goto('/')

  await expect(page.getByTestId('heading')).toHaveText('Hello World')
  await expect(page.getByTestId('button').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('analytics package loads on the server without a document', async () => {
  const { trackDsEvents } = await import('@helvetia-design/analytics')
  expect(typeof globalThis.document).toBe('undefined')
  expect(trackDsEvents({ adapters: [] })()).toBeUndefined()
})

for (const style of ['wc', 'css']) {
  test(`demo ${style}: ssr ships declarative shadow DOM, csr does not`, async ({ request }) => {
    const ssr = await request.get(`/demo/${style}/ssr`)
    const csr = await request.get(`/demo/${style}/csr`)
    expect(ssr.ok()).toBeTruthy()
    expect(csr.ok()).toBeTruthy()
    expect(await ssr.text()).toContain('shadowrootmode')
    expect(await csr.text()).not.toContain('shadowrootmode')
  })
}

const hydrated = async (page: Page, path: string) => {
  await page.goto(path)
  await expect(page.locator('#demo-metrics')).toContainText(/ready \d+ ms/, { timeout: 30_000 })
}

test('demo wc scoped: only listed tags keep DSD, head has styles', async ({ request }) => {
  const html = await (await request.get('/demo/wc/scoped')).text()
  expect(dsdTags(html).filter(tag => !SHADOW_DOM_TAGS.includes(tag))).toEqual([])
  expect(html).toMatch(/<ds-button[\s>]/)
  expect(html).toMatch(/<head[\s\S]*<style[\s>][\s\S]*<\/head>/)
})

test('demo wc scoped: hydrates without errors and upgrades shadow roots', async ({ page }) => {
  const errors: string[] = []
  page.on('console', m => {
    if (m.type() === 'error' && !m.text().includes('favicon') && !m.location().url.includes('favicon'))
      errors.push(m.text())
  })
  page.on('pageerror', e => errors.push(e.message))

  await hydrated(page, '/demo/wc/scoped')

  for (const tag of ['ds-tabs', 'ds-button']) {
    expect(
      await page
        .locator(tag)
        .first()
        .evaluate(el => !!el.shadowRoot),
      tag,
    ).toBe(true)
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
  expect(errors).toEqual([])
})

for (const mode of ['scoped', 'csr']) {
  test.describe(`demo wc ${mode}: interactions after hydration`, () => {
    test.beforeEach(async ({ page }) => hydrated(page, `/demo/wc/${mode}`))

    test('tab switch shows the home panel', async ({ page }) => {
      await page.locator('ds-tab[name="home"]').click()
      await expect(page.locator('ds-tab-panel[for="home"]')).toBeVisible()
      await expect(page.locator('ds-tab-panel[for="vehicle"]')).toBeHidden()
    })

    test('accordion opens', async ({ page }) => {
      const first = page.locator('ds-accordion').first()
      await first.getByText('How do I report a claim?').click()
      await expect(first.getByText('Online, via your broker')).toBeVisible()
    })

    test('postcode input takes typing', async ({ page }) => {
      const input = page.locator('ds-input[name="postcode"] input')
      await input.fill('1000')
      await expect(input).toHaveValue('1000')
    })

    test('carousel next scrolls the track', async ({ page }) => {
      const carousel = page.locator('ds-carousel')
      await carousel.scrollIntoViewIfNeeded()
      const track = carousel.locator('[part="track"]')
      const left = () => track.evaluate(el => el.scrollLeft)
      // demo carousel has a preset value (b5), so it starts scrolled; drive it by keyboard
      await track.focus()
      await track.press('Home')
      await expect.poll(left).toBe(0)
      await track.press('End')
      await expect.poll(left).toBeGreaterThan(0)
    })
  })
}

// Regression: a preset carousel value must scroll the track, never the window, on hydration.
for (const style of ['wc', 'css']) {
  for (const mode of ['ssr', 'scoped']) {
    test(`demo ${style} ${mode}: preset carousel value scrolls the track, not the window`, async ({ page }) => {
      await hydrated(page, `/demo/${style}/${mode}`)
      const track = page.locator('ds-carousel [part="track"]')
      await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
    })
  }
}

test('demo index links all six pages', async ({ request }) => {
  const res = await request.get('/demo')
  expect(res.status()).toBe(200)
  const html = await res.text()
  for (const style of ['wc', 'css'])
    for (const mode of ['ssr', 'scoped', 'csr']) expect(html).toContain(`href="/demo/${style}/${mode}"`)
})

test('demo css scoped: only listed tags keep DSD, head has styles', async ({ request }) => {
  const html = await (await request.get('/demo/css/scoped')).text()
  expect(dsdTags(html).filter(tag => !SHADOW_DOM_TAGS.includes(tag))).toEqual([])
  expect(html).toMatch(/<head[\s\S]*<style[\s>][\s\S]*<\/head>/)
})

test('demo ?repeat is capped at 50 and falls back to 1', async ({ request }) => {
  const count = async (q: string) =>
    ((await (await request.get(`/demo/wc/ssr${q}`)).text()).match(/Insure your car with us/g) ?? []).length
  expect(await count('?repeat=999')).toBe(50)
  expect(await count('?repeat=0')).toBe(1)
  expect(await count('?repeat=abc')).toBe(1)
})

// Stencil stops rendering after `maxHydrateCount` (default 300) components and leaves the rest as bare tags.
for (const mode of ['ssr', 'scoped']) {
  test(`demo wc ${mode}: every ds-heading is server-rendered at the maximum repeat`, async ({ request }) => {
    const html = await (await request.get(`/demo/wc/${mode}?repeat=50`)).text()
    const headings = html.match(/<ds-heading\b[^>]*>/g) ?? []
    expect(headings.length).toBeGreaterThan(300)
    expect(headings.filter(tag => !/\bhydrated\b/.test(tag))).toEqual([])
  })
}

test('demo: unknown style or mode is 404', async ({ request }) => {
  expect((await request.get('/demo/foo/ssr')).status()).toBe(404)
  expect((await request.get('/demo/wc/foo')).status()).toBe(404)
})
