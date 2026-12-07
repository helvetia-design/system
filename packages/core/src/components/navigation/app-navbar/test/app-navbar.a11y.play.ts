import { DsAppNavbar, expect, recordMotion, test } from '@helvetia-design/playwright'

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

/**
 * MOTION — the sidebar panel appears in place under reduced motion (2.3.3, 2.4.3)
 * ─────────────────────────────────────────────────────
 */

test.describe('motion', () => {
  const MOTION_CASES = [
    { reducedMotion: 'reduce', slides: false },
    { reducedMotion: 'no-preference', slides: true },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, slides }) => {
    test(`${reducedMotion}: keyboard opens the sidebar, Escape closes it, focus stays on the burger`, async ({
      page,
      a11y,
    }) => {
      await page.setViewportSize({ width: 600, height: 600 })
      await page.emulateMedia({ reducedMotion })
      await page.mount(`
        <ds-app-navbar>
          <a href="/" slot="brand">Logo</a>
          <a href="/about" slot="menu-start">About</a>
        </ds-app-navbar>`)
      const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))
      await navbar.hamburger.focus()

      const motion = recordMotion(page)
      await page.keyboard.press('Enter')
      await expect(navbar.hamburger).toHaveAttribute('aria-expanded', 'true')
      await expect(navbar.hamburger).toBeFocused()
      expect((await motion).includes('transform')).toBe(slides)
      await expect(navbar.sidebarPanel).toBeVisible()
      await a11y('ds-app-navbar')

      await page.keyboard.press('Escape')
      await expect(navbar.hamburger).toHaveAttribute('aria-expanded', 'false')
      await expect(navbar.hamburger).toBeFocused()
    })
  })
})
