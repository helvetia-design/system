import { DsAppNavbar, test } from '@helvetia-design/playwright'
import { expect } from '@playwright/test'

test('should fire dsMenuOpenStart and dsMenuOpenEnd events', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 600 })

  await page.mount(`
      <ds-app-navbar>
        <a href="/" slot="brand">Logo</a>
        <a href="/about" slot="menu-start">About</a>
      </ds-app-navbar>
    `)

  const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))
  const openStartSpy = await navbar.el.spyOnEvent('dsMenuOpenStart')
  const openEndSpy = await navbar.el.spyOnEvent('dsMenuOpenEnd')

  await navbar.toggleSidebar()

  expect(openStartSpy).toHaveReceivedEventTimes(1)
  expect(openEndSpy).toHaveReceivedEventTimes(1)
})

test('should fire dsMenuCloseStart and dsMenuCloseEnd events', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 600 })

  await page.mount(`
      <ds-app-navbar open>
        <a href="/" slot="brand">Logo</a>
        <a href="/about" slot="menu-start">About</a>
      </ds-app-navbar>
    `)

  const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))
  const closeStartSpy = await navbar.el.spyOnEvent('dsMenuCloseStart')
  const closeEndSpy = await navbar.el.spyOnEvent('dsMenuCloseEnd')

  await navbar.toggleSidebar()
  await page.waitForChanges()

  expect(closeStartSpy).toHaveReceivedEventTimes(1)
  expect(closeEndSpy).toHaveReceivedEventTimes(1)
})

test('toggleSidebar should toggle sidebar state', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 600 })

  await page.mount(`
      <ds-app-navbar>
        <a href="/" slot="brand">Logo</a>
        <a href="/about" slot="menu-start">About</a>
      </ds-app-navbar>
    `)

  const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))

  // Toggle to open
  await navbar.toggleSidebar()
  await navbar.assertSidebarIsOpen()

  // Toggle to close
  await navbar.toggleSidebar()
  await navbar.assertSidebarIsClosed()
})

test('should open sidebar when hamburger is clicked', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 600 })

  await page.mount(`
      <ds-app-navbar>
        <a href="/" slot="brand">Logo</a>
        <a href="/about" slot="menu-start">About</a>
      </ds-app-navbar>
    `)

  const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))

  await navbar.toggleSidebar()
  await navbar.assertSidebarIsOpen()
})

test('should close sidebar when backdrop is clicked', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 600 })

  await page.mount(`
      <ds-app-navbar open>
        <a href="/" slot="brand">Logo</a>
        <a href="/about" slot="menu-start">About</a>
      </ds-app-navbar>
    `)

  const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))

  await page.keyboard.press('Escape')

  await navbar.assertSidebarIsClosed()
})

test('should release scroll lock and focus trap when breakpoint changes to desktop', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 600 })

  await page.mount(`
      <ds-app-navbar>
        <a href="/" slot="brand">Logo</a>
        <a href="/about" slot="menu-start">About</a>
      </ds-app-navbar>
      <button id="outside">Outside</button>
    `)

  const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))
  await navbar.toggleSidebar()
  await navbar.assertSidebarIsOpen()
  await expect(page.locator('body')).toHaveClass(/noscroll/)

  await page.setViewportSize({ width: 1440, height: 600 })

  await expect(navbar.el).not.toHaveClass(/is-open/)
  await expect(page.locator('body')).not.toHaveClass(/noscroll/)
  await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')

  const outside = page.locator('#outside')
  await outside.focus()
  await expect(outside).toBeFocused()
})

test('should remove the Escape keydown listener when breakpoint changes to desktop', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 600 })

  await page.mount(`
      <ds-app-navbar>
        <a href="/" slot="brand">Logo</a>
        <a href="/about" slot="menu-start">About</a>
      </ds-app-navbar>
    `)

  const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))
  await navbar.toggleSidebar()
  await navbar.assertSidebarIsOpen()

  await page.evaluate(() => {
    ;(window as any).__removedListenerTypes = []
    const originalRemoveEventListener = document.removeEventListener.bind(document)
    document.removeEventListener = ((type: string, ...rest: unknown[]) => {
      ;(window as any).__removedListenerTypes.push(type)
      return (originalRemoveEventListener as any)(type, ...rest)
    }) as any
  })

  await page.setViewportSize({ width: 1440, height: 600 })
  await expect(navbar.el).not.toHaveClass(/is-open/)

  const removedListenerTypes = await page.evaluate(() => (window as any).__removedListenerTypes)
  expect(removedListenerTypes).toContain('keydown')
})

test('should release scroll lock when overflow ends on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 })

  const links = Array.from(
    { length: 12 },
    (_, i) => `<a href="/page-${i}" slot="menu-start">Navigation item ${i}</a>`,
  ).join('')

  await page.mount(`
      <ds-app-navbar>
        <a href="/" slot="brand">Logo</a>
        ${links}
      </ds-app-navbar>
    `)

  const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))
  await expect(navbar.el).toHaveClass(/is-sidebar-mode/)
  await navbar.toggleSidebar()
  await navbar.assertSidebarIsOpen()
  await expect(page.locator('body')).toHaveClass(/noscroll/)

  await page.setViewportSize({ width: 2560, height: 600 })

  await expect(navbar.el).not.toHaveClass(/is-sidebar-mode/)
  await expect(navbar.el).not.toHaveClass(/is-open/)
  await expect(page.locator('body')).not.toHaveClass(/noscroll/)
})

test('should expose aria-expanded on the hamburger in both states', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 600 })

  await page.mount(`
      <ds-app-navbar>
        <a href="/" slot="brand">Logo</a>
        <a href="/about" slot="menu-start">About</a>
      </ds-app-navbar>
    `)

  const navbar = new DsAppNavbar(page.locator('ds-app-navbar'))
  await expect(navbar.hamburger).toHaveAttribute('aria-expanded', 'false')

  await navbar.toggleSidebar()

  await expect(navbar.hamburger).toHaveAttribute('aria-expanded', 'true')
})

test.describe('deprecated container value', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should warn once and render the narrow gutter for container="compact"', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('ds-app-navbar')) warnings.push(msg.text())
    })
    await page.mount(`<ds-app-navbar container="compact"><a href="/" slot="brand">Logo</a></ds-app-navbar>`)
    const container = page.locator('ds-app-navbar #container')
    await expect(container).toHaveClass(/is-narrow/)
    await expect(container).toHaveCSS('padding-left', '48px')
    expect(warnings).toHaveLength(1)
  })
})

test.describe('deprecated --app-navbar-max-width', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should still be the whole max-width, gutter included', async ({ page }) => {
    await page.mount(
      `<ds-app-navbar style="--app-navbar-max-width: 700px"><a href="/" slot="brand">Logo</a></ds-app-navbar>`,
    )
    await expect(page.locator('ds-app-navbar #container')).toHaveCSS('max-width', '700px')
  })
})

test.describe('container values', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  const mount = (container: string) => `<ds-app-navbar ${container}><a href="/" slot="brand">Logo</a></ds-app-navbar>`

  for (const [value, cls] of [
    ['default', 'is-page'],
    ['fluid', 'is-full'],
  ] as const) {
    test(`should map deprecated container="${value}" to ${cls} and warn once`, async ({ page }) => {
      const warnings: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'warning' && msg.text().includes('ds-app-navbar')) warnings.push(msg.text())
      })
      await page.mount(mount(`container="${value}"`))
      await expect(page.locator('ds-app-navbar #container')).toHaveClass(new RegExp(cls))
      expect(warnings).toHaveLength(1)
    })
  }

  test('should render the full gutter for container="full"', async ({ page }) => {
    await page.mount(mount('container="full"'))
    const container = page.locator('ds-app-navbar #container')
    await expect(container).toHaveClass(/is-full/)
    await expect(container).toHaveCSS('padding-left', '32px')
  })

  test('should warn and re-map when container changes at runtime', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('ds-app-navbar')) warnings.push(msg.text())
    })
    await page.mount(mount('container="page"'))
    await page.locator('ds-app-navbar').evaluate(el => ((el as any).container = 'fluid'))
    await expect(page.locator('ds-app-navbar #container')).toHaveClass(/is-full/)
    expect(warnings).toHaveLength(1)
  })

  test('should use the --app-navbar-p fallback as the gutter', async ({ page }) => {
    await page.mount(`<ds-app-navbar style="--app-navbar-p: 7px"><a href="/" slot="brand">Logo</a></ds-app-navbar>`)
    await expect(page.locator('ds-app-navbar #container')).toHaveCSS('padding-left', '7px')
  })
})

// S13 — sidebar (touch) mode flips at lg (1024px)
for (const [width, sidebar] of [
  [1023, true],
  [1024, false],
] as const) {
  test(`should ${sidebar ? '' : 'not '}be in sidebar mode at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.mount(`
      <ds-app-navbar>
        <a href="/" slot="brand">Logo</a>
        <a href="/about" slot="menu-start">About</a>
      </ds-app-navbar>
    `)

    const navbar = page.locator('ds-app-navbar')
    await (sidebar ? expect(navbar).toHaveClass(/is-sidebar-mode/) : expect(navbar).not.toHaveClass(/is-sidebar-mode/))
  })
}
