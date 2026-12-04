import { expect, test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`
    <ds-app-navbar>
      <a href="/" slot="brand">Logo</a>
      <h1 slot="title">App Title</h1>
      <a href="/about" slot="menu-start">About</a>
      <button class="button" slot="menu-end">Sign In</button>
    </ds-app-navbar>
  `)
  await a11y('ds-app-navbar')
})

test('light variant', async ({ page, a11y }) => {
  await page.mount(`
    <ds-app-navbar light>
      <a href="/" slot="brand">Logo</a>
      <h1 slot="title">App Title</h1>
      <a href="/about" slot="menu-start">About</a>
      <button class="button" slot="menu-end">Sign In</button>
    </ds-app-navbar>
  `)
  await a11y('ds-app-navbar')
})

const navbar = (container = '') => `
  <ds-app-navbar ${container && `container="${container}"`}>
    <a href="/" slot="brand">Logo</a>
    <h1 slot="title">App Title</h1>
    <a href="/about" slot="menu-start">About</a>
    <button class="button" slot="menu-end">Sign In</button>
  </ds-app-navbar>`

const noHorizontalScroll = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth

test.describe('1.4.10 reflow at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })
  ;['page', 'narrow', 'full'].forEach(container => {
    test(`container="${container}" has no horizontal scroll`, async ({ page, a11y }) => {
      await page.mount(navbar(container))
      expect(await page.evaluate(noHorizontalScroll)).toBe(true)
      await a11y('ds-app-navbar')
    })
  })
})

test.describe('deprecated container values', () => {
  ;[
    ['default', 'page'],
    ['compact', 'narrow'],
    ['fluid', 'full'],
  ].forEach(([deprecated, replacement]) => {
    test(`container="${deprecated}" keeps the landmark and names of "${replacement}"`, async ({ page }) => {
      await page.mount(navbar(replacement))
      const expected = await page.locator('ds-app-navbar').ariaSnapshot()
      await page.mount(navbar(deprecated))
      await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveCount(1)
      expect(await page.locator('ds-app-navbar').ariaSnapshot()).toBe(expected)
    })
  })
})
