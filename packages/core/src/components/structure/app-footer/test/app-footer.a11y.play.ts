import { expect, test } from '@helvetia-design/playwright'

test('default', async ({ page, a11y }) => {
  await page.mount(`
    <ds-app-footer>
      <p>Footer Content</p>
      <a slot="links" href="/impressum">Impressum</a>
      <a slot="links" href="/privacy">Datenschutz</a>
      <a slot="social-links" href="https://www.linkedin.com" aria-label="LinkedIn">
        <ds-icon name="linkedin"></ds-icon>
      </a>
    </ds-app-footer>
  `)

  await a11y('ds-app-footer')
})

const footer = (container = '') => `
  <ds-app-footer ${container && `container="${container}"`}>
    <p>Footer Content</p>
    <a slot="links" href="/impressum">Impressum</a>
    <a slot="links" href="/privacy">Datenschutz</a>
    <a slot="social-links" href="https://www.linkedin.com" aria-label="LinkedIn">
      <ds-icon name="linkedin"></ds-icon>
    </a>
  </ds-app-footer>`

const noHorizontalScroll = () => document.documentElement.scrollWidth <= document.documentElement.clientWidth

test.describe('1.4.10 reflow at 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })
  ;['page', 'narrow', 'full'].forEach(container => {
    test(`container="${container}" has no horizontal scroll`, async ({ page, a11y }) => {
      await page.mount(footer(container))
      expect(await page.evaluate(noHorizontalScroll)).toBe(true)
      await a11y('ds-app-footer')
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
      await page.mount(footer(replacement))
      const expected = await page.locator('ds-app-footer').ariaSnapshot()
      await page.mount(footer(deprecated))
      expect(await page.locator('ds-app-footer').ariaSnapshot()).toBe(expected)
      // mount() wraps in <main>, where <footer> is not contentinfo; move the host to <body> as in a real page
      await page.locator('ds-app-footer').evaluate(host => document.body.append(host))
      await expect(page.getByRole('contentinfo')).toHaveCount(1)
    })
  })
})
