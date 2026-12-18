import { DsSnackbar, expect, test, type DsPage } from '@helvetia-design/playwright'
import { COLOR_ICONS, UNSAFE_SVG } from './alert-icons'

test.describe('component', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.mount(`
      <ds-snackbar heading="My Snackbar" action="Action" closable>This is a Snackbar content!</ds-tag>
    `)
  })

  test('Should have content', async ({ page }) => {
    const component = new DsSnackbar(page.locator('ds-snackbar'))

    await component.assertToBeVisible()
    await component.assertToHaveHeading('My Snackbar')
    await component.assertToContainText('This is a Snackbar')
  })

  test('Should fire dsCloseClick event', async ({ page }) => {
    const component = new DsSnackbar(page.locator('ds-snackbar'))
    const spy = await component.el.spyOnEvent('dsCloseClick')

    await component.clickClose()

    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail(null)
  })

  test('Should fire dsActionClick event', async ({ page }) => {
    const component = new DsSnackbar(page.locator('ds-snackbar'))
    const spy = await component.el.spyOnEvent('dsActionClick')

    await component.clickAction('Action')

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('should size the action and close buttons to their content from tablet up', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 600 })
    const group = (await page.locator('ds-snackbar #action').boundingBox())!
    const close = (await page.locator('ds-snackbar #action ds-close').boundingBox())!

    expect(close.width).toBeLessThan(group.width / 2)
  })
})

test.describe('timed snackbar', () => {
  const DURATION = 1000
  // past duration plus the exit animation, so a running timer would have removed the snackbar
  const PAST_EXPIRY = 5000

  const mountTimed = async (page: DsPage) => {
    await page.clock.install()
    await page.mount(`<ds-alert-container type="snackbar"></ds-alert-container><button id="after">After</button>`)
    const container = page.locator('ds-alert-container')
    await container.evaluate(
      (el: HTMLDsAlertContainerElement, duration: number) =>
        el.addAlert({ heading: 'Saved', message: 'Done.', action: 'Undo', duration } as any),
      DURATION,
    )
    const snackbar = container.locator('ds-snackbar')
    await expect(snackbar).toHaveClass(/is-visible/)
    return { snackbar, innerButton: snackbar.locator('ds-button[part="button"]').getByRole('button') }
  }

  const leavePointer = (page: DsPage) => page.mouse.move(0, 0)

  test('focus inside pauses auto-dismiss; leaving resumes it (2.2.1)', async ({ page }) => {
    const { snackbar, innerButton } = await mountTimed(page)

    await innerButton.focus()
    await page.clock.runFor(PAST_EXPIRY)
    await expect(snackbar).toHaveCount(1)

    await page.locator('#after').focus()
    await page.clock.runFor(PAST_EXPIRY)
    await expect(snackbar).toHaveCount(0)
  })

  test('hover pauses auto-dismiss; the pointer leaving resumes it', async ({ page }) => {
    const { snackbar } = await mountTimed(page)

    await snackbar.hover()
    await page.clock.runFor(PAST_EXPIRY)
    await expect(snackbar).toHaveCount(1)

    await leavePointer(page)
    await page.clock.runFor(PAST_EXPIRY)
    await expect(snackbar).toHaveCount(0)
  })

  test('the pointer leaving keeps the snackbar while focus is inside', async ({ page }) => {
    const { snackbar, innerButton } = await mountTimed(page)

    await snackbar.hover()
    await innerButton.focus()
    await leavePointer(page)
    await page.clock.runFor(PAST_EXPIRY)
    await expect(snackbar).toHaveCount(1)
  })

  test('focus leaving keeps the snackbar while the pointer is over it', async ({ page }) => {
    const { snackbar, innerButton } = await mountTimed(page)

    await innerButton.focus()
    await snackbar.hover()
    await page.locator('#after').focus()
    await page.clock.runFor(PAST_EXPIRY)
    await expect(snackbar).toHaveCount(1)

    await leavePointer(page)
    await page.clock.runFor(PAST_EXPIRY)
    await expect(snackbar).toHaveCount(0)
  })
})

test.describe('mobile', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
  })

  test('should name the collapsed button with the action and the heading', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="My Snackbar">Content</ds-snackbar>`)

    await expect(page.getByRole('button', { name: 'Benachrichtigung anzeigen: My Snackbar' })).toBeVisible()
  })

  test('should mark the collapsed button as not expanded', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="My Snackbar">Content</ds-snackbar>`)

    await expect(
      page.getByRole('button', { name: 'Benachrichtigung anzeigen: My Snackbar', expanded: false }),
    ).toBeVisible()
  })

  test('should keep focus inside the snackbar after expanding with the keyboard', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="My Snackbar" closable>Content</ds-snackbar>`)
    const component = new DsSnackbar(page.locator('ds-snackbar'))

    await component.expandButton.focus()
    await page.keyboard.press('Enter')

    await expect(component.expandButton).toHaveCount(0)
    await expect(component.el.locator('#content')).toBeFocused()
  })

  test('should fall back to the localised text without heading', async ({ page }) => {
    await page.mount(`<ds-snackbar>Content</ds-snackbar>`)

    await expect(page.getByRole('button', { name: 'Benachrichtigung anzeigen' })).toBeVisible()
  })

  test('should use the configured language for the fallback text', async ({ page }) => {
    await page.mount(`<ds-root language="en"><ds-snackbar>Content</ds-snackbar></ds-root>`)

    await expect(page.getByRole('button', { name: 'Show notification' })).toBeVisible()
  })

  test('should separate the action and the heading with the French spacing', async ({ page }) => {
    await page.mount(`<ds-root language="fr"><ds-snackbar heading="My Snackbar">Content</ds-snackbar></ds-root>`)

    await expect(page.getByRole('button', { name: 'Afficher la notification : My Snackbar' })).toBeVisible()
  })

  test('should render the collapsed button as a square tile with the mobile button tokens', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="My Snackbar" color="warning">Content</ds-snackbar>`)
    const px = (name: string) =>
      page.evaluate(n => {
        const probe = document.createElement('span')
        probe.style.width = `var(--ds-snackbar-${n})`
        document.body.append(probe)
        const w = parseFloat(getComputedStyle(probe).width)
        probe.remove()
        return w
      }, name)
    const box = (await page.locator('ds-snackbar').boundingBox())!
    const icon = (await page.locator('ds-snackbar #mobile-button ds-icon').boundingBox())!

    expect(box.width).toBe(await px('mobile-button-size'))
    expect(box.height).toBe(box.width)
    expect(icon.width).toBe(await px('mobile-button-icon-size'))
    expect(icon.y + icon.height / 2).toBe(box.y + box.height / 2)
  })

  test('should shrink the brand icon to fit the square collapsed button', async ({ page }) => {
    await page.mount(
      `<ds-snackbar heading="H" svg='<svg viewBox="0 0 8 8"><path d="M0 0h8v8z"/></svg>'>M</ds-snackbar>`,
    )
    const tile = (await page.locator('ds-snackbar').boundingBox())!
    const icon = (await page.locator('ds-snackbar #mobile-button ds-brand-icon').boundingBox())!

    expect(tile.height).toBe(tile.width)
    expect(icon.height).toBeLessThan(tile.height)
    expect(icon.width).toBe(icon.height)
    expect(icon.width).toBe(
      await page.evaluate(() => {
        const probe = document.createElement('span')
        probe.style.width = 'var(--ds-snackbar-mobile-button-brand-icon-size)'
        document.body.append(probe)
        const w = parseFloat(getComputedStyle(probe).width)
        probe.remove()
        return w
      }),
    )
  })

  test('should expose the message to assistive technology while collapsed', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="My Snackbar">Collapsed message</ds-snackbar>`)

    await expect(page.getByRole('button', { name: 'Benachrichtigung anzeigen: My Snackbar' })).toBeVisible()
    await expect(page.locator('ds-snackbar')).toMatchAriaSnapshot(`
      - button /Benachrichtigung anzeigen.+My Snackbar/
      - status:
        - heading "My Snackbar" [level=2]
        - text: Collapsed message
    `)
  })

  test('should expand and show action and close after clicking the collapsed button', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="My Snackbar" action="Action" closable>Content</ds-snackbar>`)
    const component = new DsSnackbar(page.locator('ds-snackbar'))
    await expect(component.el).toHaveClass(/is-mobile-closed/)

    await component.expand()

    await expect(component.el).toHaveClass(/is-mobile-open/)
    await expect(component.el).not.toHaveClass(/is-mobile-closed/)
    await expect(component.expandButton).not.toBeAttached()
    await expect(component.actions.filter({ hasText: 'Action' })).toBeVisible()
    await expect(component.close.el).toBeVisible()
  })
})

test.describe('component with actionHref', () => {
  test('Should navigate when clicking the action', async ({ page }) => {
    await page.mount(
      `<ds-snackbar heading="My Snackbar" action="Open" action-href="#details">This is a Snackbar content!</ds-snackbar>`,
    )
    const component = new DsSnackbar(page.locator('ds-snackbar'))

    const popupPromise = page.waitForEvent('popup')

    await component.clickAction('Open')

    const popup = await popupPromise
    await expect(popup).toHaveURL(/#details$/)
  })
})

test.describe('headingLevel', () => {
  test('should render the heading as h2 by default', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="H">Message</ds-snackbar>`)

    await expect(page.getByRole('heading', { level: 2, name: 'H' })).toBeVisible()
  })

  test('should render the heading with the given headingLevel', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="H" heading-level="h3">Message</ds-snackbar>`)

    await expect(page.getByRole('heading', { level: 3, name: 'H' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0)
  })

  test('should keep the heading size the same for every headingLevel', async ({ page }) => {
    const sizes: string[] = []
    for (const level of ['', 'h1', 'h4', 'span']) {
      await page.mount(`<ds-snackbar heading="H" ${level ? `heading-level="${level}"` : ''}>Message</ds-snackbar>`)
      sizes.push(
        await page.locator('ds-snackbar [part="heading"]').evaluate(el => {
          const s = getComputedStyle(el)
          return [s.fontSize, s.lineHeight, s.fontWeight].join('|')
        }),
      )
    }

    expect(new Set(sizes).size).toBe(1)
  })
})

test.describe('live region', () => {
  test('should be the content element and exclude close and action', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="My Heading" action="Undo" closable>The message</ds-snackbar>`)
    const component = new DsSnackbar(page.locator('ds-snackbar'))
    const region = component.liveRegion

    await expect(component.el).not.toHaveAttribute('role')
    await expect(region).toHaveCount(1)
    await expect(region).toHaveAttribute('part', 'content')
    await expect(region).toHaveAttribute('role', 'status')
    await expect(region).toHaveAttribute('aria-live', 'polite')
    await expect(region.locator('ds-close, #action')).toHaveCount(0)
    await expect(component.close.el).toBeVisible()
    await expect(component.el.locator('#action')).toBeVisible()
    const snapshot = await region.ariaSnapshot()
    expect(snapshot).toMatch(/My Heading/)
    expect(snapshot).toMatch(/The message/)
  })

  test('should fall back to h2 for an invalid heading-level', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="H" heading-level="div">Message</ds-snackbar>`)
    const component = new DsSnackbar(page.locator('ds-snackbar'))

    expect(await component.heading.evaluate(el => el.tagName)).toBe('H2')
  })
})

// S13 — collapsed (mobile) layout flips at md (768px)
test.describe('breakpoint', () => {
  for (const [width, collapsed] of [
    [767, true],
    [768, false],
  ] as const) {
    test(`should ${collapsed ? '' : 'not '}render the collapsed button at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.mount(`<ds-snackbar heading="My Snackbar">Content</ds-snackbar>`)

      const button = page.getByRole('button', { name: 'My Snackbar' })
      await (collapsed ? expect(button).toBeVisible() : expect(button).toHaveCount(0))
    })
  }
})

test.describe('mobile expand', () => {
  test('should not render the collapsed button on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.mount(`<ds-snackbar heading="My Snackbar" action="Action" closable>Content</ds-snackbar>`)
    const component = new DsSnackbar(page.locator('ds-snackbar'))
    await component.assertToBeVisible()

    await expect(component.expandButton).not.toBeAttached()
    await expect(component.el).not.toHaveClass(/is-mobile-open/)
    await expect(component.el).not.toHaveClass(/is-mobile-closed/)
  })

  test('should collapse when the viewport shrinks to mobile', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.mount(`<ds-snackbar heading="My Snackbar">Content</ds-snackbar>`)
    const component = new DsSnackbar(page.locator('ds-snackbar'))
    await expect(component.el).not.toHaveClass(/is-mobile-closed/)

    await page.setViewportSize({ width: 375, height: 667 })

    await expect(component.el).toHaveClass(/is-mobile-closed/)
    await expect(component.expandButton).toBeAttached()
  })
})

test.describe('icon', () => {
  for (const [color, name] of COLOR_ICONS) {
    test(`should show the ${name} icon for ${color}`, async ({ page }) => {
      await page.mount(`<ds-snackbar color="${color}" heading="H">Message</ds-snackbar>`)

      await expect(page.locator('ds-snackbar [part="icon"]')).toHaveAttribute('name', name)
    })
  }

  test('should prefer the icon prop over the color icon', async ({ page }) => {
    await page.mount(`<ds-snackbar color="danger" icon="star" heading="H">Message</ds-snackbar>`)

    await expect(page.locator('ds-snackbar [part="icon"]')).toHaveAttribute('name', 'star')
  })

  test('should sanitise the svg prop', async ({ page }) => {
    await page.mount(`<ds-snackbar heading="H">Message</ds-snackbar>`)
    await page.locator('ds-snackbar').evaluate((el: HTMLDsSnackbarElement, svg: string) => {
      el.svg = svg
    }, UNSAFE_SVG)

    const icon = page.locator('ds-snackbar ds-brand-icon[part="icon"]')
    await expect(icon).toHaveCount(1)
    const svg = await icon.evaluate((el: HTMLDsBrandIconElement) => el.svg)
    expect(svg).toContain('<path')
    expect(svg).not.toContain('onload')
    expect(svg).not.toContain('<script')
    expect(await page.evaluate(() => (window as any).__pwned)).toBeUndefined()
  })
})

test.describe('state icon', () => {
  const ICONS = { info: 'info-circle', success: 'check-circle', warning: 'alert-triangle', danger: 'alert-octagon' }
  for (const [color, icon] of Object.entries(ICONS)) {
    test(`should render ${icon} for color ${color}`, async ({ page }) => {
      await page.mount(`<ds-snackbar heading="H" color="${color}">Message</ds-snackbar>`)

      await expect(page.locator('ds-snackbar #icon')).toHaveAttribute('name', icon)
    })
  }

  test('should render a brand icon for the svg prop', async ({ page }) => {
    await page.mount(
      `<ds-snackbar heading="H" color="info" svg='<svg viewBox="0 0 8 8"><path d="M0 0h8v8z"/></svg>'>M</ds-snackbar>`,
    )

    await expect(page.locator('ds-snackbar ds-brand-icon#icon')).toHaveCount(1)
    await expect(page.locator('ds-snackbar ds-icon#icon')).toHaveCount(0)
  })
})

test.describe('state word', () => {
  test('should name the collapsed mobile button with the state word first', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.mount(`<ds-snackbar heading="Gespeichert" color="success">Content</ds-snackbar>`)

    await expect(page.getByRole('button', { name: 'Erfolg: Benachrichtigung anzeigen: Gespeichert' })).toBeVisible()
  })

  test('should fall back to the word plus the localised text without heading', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.mount(`<ds-root language="en"><ds-snackbar color="warning">Content</ds-snackbar></ds-root>`)

    await expect(page.getByRole('button', { name: 'Warning: Show notification' })).toBeVisible()
  })
})
