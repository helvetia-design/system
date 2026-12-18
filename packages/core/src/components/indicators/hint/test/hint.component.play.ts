import { DsButton, DsHint, expect, expectSameComputedStyle, surfaceFlag, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should render ds-hint closed by default', async ({ page }) => {
    await page.mount(`
      <ds-hint>
        <ds-hint-title>Title</ds-hint-title>
        <ds-hint-text>Body content.</ds-hint-text>
      </ds-hint>
    `)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await dsHint.assertToBeClosed()
  })

  test('should have aria-haspopup="dialog" on trigger', async ({ page }) => {
    await page.mount(`
      <ds-hint>
        <ds-hint-title>Title</ds-hint-title>
        <ds-hint-text>Body.</ds-hint-text>
      </ds-hint>
    `)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await expect(dsHint.trigger).toHaveAttribute('aria-haspopup', 'dialog')
  })

  test('should use triggerLabel as aria-label on trigger', async ({ page }) => {
    await page.mount(`
      <ds-hint trigger-label="Learn more">
        <ds-hint-title>Title</ds-hint-title>
        <ds-hint-text>Body.</ds-hint-text>
      </ds-hint>
    `)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await expect(dsHint.trigger).toHaveAttribute('aria-label', 'Learn more')
  })

  test('should open on present()', async ({ page }) => {
    await page.mount(`
      <ds-hint>
        <ds-hint-title>Title</ds-hint-title>
        <ds-hint-text>Body.</ds-hint-text>
      </ds-hint>
    `)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await dsHint.assertToBeClosed()

    await page.evaluate(() => (document.querySelector('ds-hint') as any).present())

    await dsHint.assertToBeOpen()
  })

  test('should close on dismiss()', async ({ page }) => {
    await page.mount(`
      <ds-hint>
        <ds-hint-title>Title</ds-hint-title>
        <ds-hint-text>Body.</ds-hint-text>
      </ds-hint>
    `)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await page.evaluate(() => (document.querySelector('ds-hint') as any).present())
    await dsHint.assertToBeOpen()

    await page.evaluate(() => (document.querySelector('ds-hint') as any).dismiss())

    await dsHint.assertToBeClosed()
  })

  test('should toggle on trigger click', async ({ page }) => {
    await page.mount(`
      <ds-hint>
        <ds-hint-title>Title</ds-hint-title>
        <ds-hint-text>Body.</ds-hint-text>
      </ds-hint>
    `)
    const dsHint = new DsHint(page.locator('ds-hint'))

    await dsHint.clickTrigger()
    await dsHint.assertToBeOpen()

    await dsHint.clickTrigger()
    await dsHint.assertToBeClosed()
  })

  test('should have changed the panel state when toggle() resolves', async ({ page }) => {
    await page.mount(`
      <ds-hint>
        <ds-hint-title>Title</ds-hint-title>
        <ds-hint-text>Body.</ds-hint-text>
      </ds-hint>
    `)

    const states = await page.evaluate(async () => {
      const hint = document.querySelector('ds-hint') as any
      const popup = hint.shadowRoot.querySelector('ds-popup') as any
      const delayed = (open: boolean) => async () => {
        const settled = new Promise(resolve =>
          popup.addEventListener(open ? 'dsDidPresent' : 'dsDidDismiss', resolve, { once: true }),
        )
        await new Promise(resolve => setTimeout(resolve, 50))
        popup.open = open
        await settled
      }
      Object.defineProperty(popup, 'present', { value: delayed(true) })
      Object.defineProperty(popup, 'dismiss', { value: delayed(false) })
      await hint.toggle()
      const afterFirst = popup.open
      await hint.toggle()
      return { afterFirst, afterSecond: popup.open }
    })

    expect(states).toEqual({ afterFirst: true, afterSecond: false })
  })

  test('should set aria-expanded to true when open', async ({ page }) => {
    await page.mount(`
      <ds-hint>
        <ds-hint-title>Title</ds-hint-title>
        <ds-hint-text>Body.</ds-hint-text>
      </ds-hint>
    `)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await page.evaluate(() => (document.querySelector('ds-hint') as any).present())

    await expect(dsHint.trigger).toHaveAttribute('aria-expanded', 'true')
  })

  test('should assign ds-hint-title to title slot', async ({ page }) => {
    await page.mount(`
      <ds-hint>
        <ds-hint-title>My Hint Title</ds-hint-title>
        <ds-hint-text>Body.</ds-hint-text>
      </ds-hint>
    `)
    const slotValue = await page.evaluate(() => {
      return document.querySelector('ds-hint-title')?.slot
    })
    expect(slotValue).toBe('title')
  })

  test('should render title and body content in panel', async ({ page }) => {
    await page.mount(`
      <ds-hint>
        <ds-hint-title>My Title</ds-hint-title>
        <ds-hint-text>My body text.</ds-hint-text>
      </ds-hint>
    `)
    await page.evaluate(() => (document.querySelector('ds-hint') as any).present())

    const hint = page.locator('ds-hint')
    await expect(hint.locator('ds-hint-title')).toContainText('My Title')
    await expect(hint.locator('ds-hint-text')).toContainText('My body text.')
  })

  test('should not render a ds-tooltip on the trigger, the label is its accessible name', async ({ page }) => {
    await page.mount(`<ds-hint trigger-label="More info"><ds-hint-text>Body</ds-hint-text></ds-hint>`)

    await expect(page.locator('ds-hint ds-tooltip[reference="trigger"]')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'More info' })).toBeVisible()
  })

  test('should grow the trigger icon on hover and never show a halo', async ({ page }) => {
    await page.mount(`<ds-hint color="danger"><ds-hint-text>Body</ds-hint-text></ds-hint>`)
    const trigger = page.locator('ds-hint [part="trigger"]')
    const token = (prop: 'color' | 'backgroundColor', name: string) =>
      page.evaluate(
        ([p, n]) => {
          const probe = document.createElement('span')
          probe.style[p as 'color'] = `var(--ds-hint-${n})`
          document.body.append(probe)
          const c = getComputedStyle(probe)[p as 'color']
          probe.remove()
          return c
        },
        [prop, name],
      )
    const color = () => trigger.evaluate(el => getComputedStyle(el).color)
    const halo = () => trigger.evaluate(el => getComputedStyle(el).backgroundColor)
    const transparent = 'rgba(0, 0, 0, 0)'

    const icon = page.locator('ds-hint [part="trigger"] ds-icon')
    const grow = () => icon.evaluate(el => [getComputedStyle(el).scale, getComputedStyle(el).filter].join('|'))

    const base = await token('color', 'danger-trigger-color-icon-base')
    await expect.poll(color).toBe(base)
    await expect.poll(halo).toBe(transparent)
    await trigger.hover()
    // hover: the icon grows and brightens; color and halo stay
    await expect.poll(grow).toBe('1.15|brightness(1.25)')
    await expect.poll(color).toBe(base)
    await expect.poll(halo).toBe(transparent)
    await page.mouse.down()
    await expect.poll(color).toBe(await token('color', 'danger-trigger-color-icon-active'))
    // pressed: no halo either, only the icon color and the press nudge
    await expect.poll(halo).toBe(transparent)
    await page.mouse.up()
  })
})

test.describe('dialog accessible name', () => {
  test('should use label as dialog name', async ({ page }) => {
    await page.mount(`<ds-hint label="Label text">Body.</ds-hint>`)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await dsHint.clickTrigger()

    await expect(page.getByRole('dialog', { name: 'Label text' })).toBeVisible()
  })

  test('should use slotted title text as dialog name', async ({ page }) => {
    await page.mount(`<ds-hint><span slot="title">Slotted title</span>Body.</ds-hint>`)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await dsHint.clickTrigger()

    await expect(page.getByRole('dialog', { name: 'Slotted title' })).toBeVisible()
  })

  test('should fall back to the trigger label as dialog name', async ({ page }) => {
    await page.mount(`<ds-hint trigger-label="Learn more">Body.</ds-hint>`)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await dsHint.clickTrigger()

    await expect(page.getByRole('dialog', { name: 'Learn more' })).toBeVisible()
  })

  test('should fall back to the localised trigger label as dialog name', async ({ page }) => {
    await page.mount(`<ds-hint>Body.</ds-hint>`)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await dsHint.clickTrigger()

    await expect(page.getByRole('dialog', { name: 'Weitere Informationen' })).toBeVisible()
  })

  test('should name the drawer dialog on touch devices', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.mount(`<ds-hint label="Label text">Body.</ds-hint>`)
    const dsHint = new DsHint(page.locator('ds-hint'))
    await dsHint.clickTrigger()

    await expect(page.locator('ds-hint ds-drawer')).toBeAttached()
    await expect(page.getByRole('dialog', { name: 'Label text' })).toBeVisible()
  })

  for (const [width, kind] of [
    [767, 'drawer'],
    [1024, 'popup'],
  ] as const) {
    test(`should open as ${kind} at ${width}px`, { tag: '@touch' }, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.mount(`<ds-hint label="Label text">Body.</ds-hint>`)
      const dsHint = new DsHint(page.locator('ds-hint'))
      await dsHint.trigger.tap()

      await dsHint.assertToBeOpen()
      if (kind === 'drawer') await expect(page.locator('ds-hint ds-drawer')).toBeAttached()
      else await expect(page.locator('ds-hint ds-drawer')).toHaveCount(0)
    })
  }
})

test.describe('dismiss', () => {
  const hintMarkup = `
    <ds-hint>
      <ds-hint-title>Title</ds-hint-title>
      <ds-hint-text>Body.</ds-hint-text>
    </ds-hint>
  `

  test.describe('desktop', () => {
    let dsHint: DsHint

    test.beforeEach(async ({ page }) => {
      await page.mount(hintMarkup)
      dsHint = new DsHint(page.locator('ds-hint'))
      await dsHint.clickTrigger()
      await dsHint.assertToBeOpen()
    })

    test('should close on Escape', async ({ page }) => {
      await page.keyboard.press('Escape')

      await dsHint.assertToBeClosed()
      await expect(page.getByRole('dialog', { name: 'Title' })).toBeHidden()
      await expect(dsHint.trigger).toBeFocused()
    })

    test('should close via the ds-close button', async ({ page }) => {
      await page.locator('ds-hint ds-close').click()

      await dsHint.assertToBeClosed()
      await expect(page.getByRole('dialog', { name: 'Title' })).toBeHidden()
      await expect(dsHint.trigger).toBeFocused()
    })
  })

  test.describe('touch', () => {
    let dsHint: DsHint

    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 })
      await page.mount(hintMarkup)
      dsHint = new DsHint(page.locator('ds-hint'))
      await dsHint.clickTrigger()
      await dsHint.assertToBeOpen()
    })

    test('should close the drawer on Escape', async ({ page }) => {
      const drawer = page.locator('ds-hint ds-drawer')
      await expect(drawer).toHaveClass(/is-open/)

      await page.keyboard.press('Escape')

      await dsHint.assertToBeClosed()
      await expect(drawer).not.toHaveClass(/is-open/)
      await expect(dsHint.trigger).toBeFocused()
    })

    test('should close the drawer via its close button', async ({ page }) => {
      const drawer = page.locator('ds-hint ds-drawer')
      await expect(drawer).toHaveClass(/is-open/)

      await page.locator('ds-hint ds-close').click()

      await dsHint.assertToBeClosed()
      await expect(drawer).not.toHaveClass(/is-open/)
      await expect(dsHint.trigger).toBeFocused()
    })
  })

  test('should keep a surrounding modal open when Escape closes the touch drawer', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.mount(`
      <ds-modal open label="M">
        <ds-modal-body>${hintMarkup}</ds-modal-body>
      </ds-modal>
    `)
    const modalDialog = page.getByRole('dialog', { name: 'M', exact: true })
    const dsHint = new DsHint(page.locator('ds-hint'))
    await expect(modalDialog).toBeVisible()
    await dsHint.clickTrigger()
    await expect(page.locator('ds-hint ds-drawer')).toHaveClass(/is-open/)

    await page.keyboard.press('Escape')

    await dsHint.assertToBeClosed()
    await expect(page.locator('ds-modal')).toHaveAttribute('open')
    await expect(modalDialog).toBeVisible()
  })
})

test.describe('color', () => {
  const body = `<ds-hint-title>Title</ds-hint-title><ds-hint-text>Body.</ds-hint-text>`

  test('should default to info with the info-circle trigger icon and a plain trigger name', async ({ page }) => {
    await page.mount(`<ds-hint>${body}</ds-hint>`)
    const dsHint = new DsHint(page.locator('ds-hint'))

    await expect(dsHint.el).toHaveClass(/is-info/)
    await expect(dsHint.trigger.locator('ds-icon')).toHaveAttribute('name', 'info-circle')
    await expect(dsHint.trigger).toHaveAttribute('aria-label', 'Weitere Informationen')
  })

  test('should show the danger shape and name the trigger with the state word', async ({ page }) => {
    await page.mount(`<ds-hint color="danger">${body}</ds-hint>`)
    const dsHint = new DsHint(page.locator('ds-hint'))

    await expect(dsHint.el).toHaveClass(/is-danger/)
    await expect(dsHint.trigger.locator('ds-icon')).toHaveAttribute('name', 'alert-octagon')
    await expect(dsHint.trigger).toHaveAttribute('aria-label', 'Fehler: Weitere Informationen')
  })
})

test.describe('own-trigger panel', () => {
  const markup = `<ds-hint color="warning"><ds-hint-title>Title</ds-hint-title><ds-hint-text>Body.</ds-hint-text></ds-hint>`

  test('should render a notched popup on desktop without a title icon', async ({ page }) => {
    await page.mount(markup)

    await expect(page.locator('ds-hint ds-popup [part="arrow"]')).toHaveCount(1)
    await expect(page.locator('ds-hint .hint-header ds-icon')).toHaveCount(0)
  })

  test('should render a drawer without arrow on touch viewports', async ({ page }) => {
    await page.setViewportSize({ width: 600, height: 800 })
    await page.mount(markup)

    await expect(page.locator('ds-hint ds-drawer')).toHaveCount(1)
    await expect(page.locator('ds-hint ds-popup')).toHaveCount(0)
    // the state icon sits left of the title
    const icon = page.locator('ds-hint .hint-title > ds-icon')
    await expect(icon).toHaveAttribute('name', 'alert-triangle')
    const [i, t] = await Promise.all([icon.boundingBox(), page.locator('ds-hint .hint-title > span').boundingBox()])
    expect(i!.x).toBeLessThan(t!.x)
  })
})

test.describe('dark panel', () => {
  const markup = (extra = '') =>
    `<ds-hint ${extra} color="warning"><ds-hint-title>Title</ds-hint-title><ds-hint-text>Body <a href="#x">link</a>.</ds-hint-text></ds-hint>`

  test('should invert the close button and render links white, bold and underlined', async ({ page }) => {
    await page.mount(markup())
    await new DsHint(page.locator('ds-hint')).clickTrigger()

    await expect(page.locator('ds-hint ds-close')).toHaveClass(/is-inverted/)
    const link = await page.locator('ds-hint a').evaluate(el => {
      const cs = getComputedStyle(el)
      return { color: cs.color, weight: Number(cs.fontWeight), decoration: cs.textDecorationLine }
    })
    expect(link).toEqual({ color: 'rgb(255, 255, 255)', weight: expect.any(Number), decoration: 'underline' })
    expect(link.weight).toBeGreaterThanOrEqual(600)
  })

  test('should close the drawer with an inverted x instead of a full-width button, focus returns', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.mount(markup())
    const dsHint = new DsHint(page.locator('ds-hint'))
    await dsHint.clickTrigger()
    await dsHint.assertToBeOpen()

    await expect(page.locator('ds-hint ds-drawer ds-button')).toHaveCount(0)
    const close = page.locator('ds-hint ds-drawer ds-close')
    await expect(close).toHaveClass(/is-inverted/)
    const hit = await close.evaluate(el => parseFloat(getComputedStyle(el, '::after').width))
    expect(hit).toBeGreaterThanOrEqual(44) // touch hit area, the × itself keeps its size
    await close.click()
    await dsHint.assertToBeClosed()
    await expect(dsHint.trigger).toBeFocused()
  })

  test('should keep the drawer x hoverable: the touch hit area sits behind the button', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.mount(markup())
    const dsHint = new DsHint(page.locator('ds-hint'))
    await dsHint.clickTrigger()
    await dsHint.assertToBeOpen()

    const close = page.locator('ds-hint ds-drawer ds-close')
    const onButton = await close.evaluate(el => {
      const r = el.getBoundingClientRect()
      return el.shadowRoot!.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.localName
    })
    expect(onButton).toBe('button')
  })

  test('should show an x without a title and close on x, Escape and outside click with focus on the trigger', async ({
    page,
  }) => {
    await page.mount(`<ds-hint><ds-hint-text>Body only.</ds-hint-text></ds-hint><button id="out">out</button>`)
    const dsHint = new DsHint(page.locator('ds-hint'))
    const close = page.locator('ds-hint ds-popup ds-close')

    await dsHint.clickTrigger()
    await expect(close).toBeVisible()
    expect((await close.boundingBox())!.width).toBeGreaterThanOrEqual(24)
    await close.click()
    await dsHint.assertToBeClosed()
    await expect(dsHint.trigger).toBeFocused()

    await dsHint.clickTrigger()
    await dsHint.assertToBeOpen()
    await page.keyboard.press('Escape')
    await dsHint.assertToBeClosed()
    await expect(dsHint.trigger).toBeFocused()

    await dsHint.clickTrigger()
    await page.mouse.click(5, 5)
    await dsHint.assertToBeClosed()
  })

  test('should put the state icon in its own left column beside title and body in reference mode', async ({ page }) => {
    await page.mount(`
      <ds-button id="x" disabled-interactive>Send</ds-button>
      <ds-hint reference="x" color="danger" label="Check input">All fields are required.</ds-hint>`)
    await page.locator('ds-button#x').hover()
    const icon = page.locator('ds-hint .hint-content > ds-icon')
    const title = page.locator('ds-hint .hint-title')
    const body = page.locator('ds-hint .hint-body')
    await expect(title).toBeVisible()

    const [i, t, b] = await Promise.all([icon.boundingBox(), title.boundingBox(), body.boundingBox()])
    expect(i!.x + i!.width).toBeLessThanOrEqual(t!.x)
    expect(Math.abs(t!.x - b!.x)).toBeLessThan(1)
    await expect(icon).toHaveAttribute('size', 'md') // same as the toast icon
    const lineHeight = await title.evaluate(el => parseFloat(getComputedStyle(el).lineHeight))
    expect(Math.abs(i!.y + i!.height / 2 - (t!.y + lineHeight / 2))).toBeLessThan(2) // centred on the first title line
  })
})

test.describe('reference mode', () => {
  const markup = (extra = '') => `
    <ds-button id="x" disabled-interactive>Send</ds-button>
    <button id="after">After</button>
    <ds-hint reference="x" color="warning" ${extra}>
      <ds-hint-title>Bitte Eingaben prüfen</ds-hint-title>
      <ds-hint-text>Alle Felder ausfüllen.</ds-hint-text>
    </ds-hint>`
  const panel = (page: any) => page.locator('ds-hint ds-tooltip')

  test('should render a tooltip and no own trigger, popup or drawer', async ({ page }) => {
    await page.mount(markup())

    await expect(page.locator('ds-hint [part="trigger"]')).toHaveCount(0)
    await expect(page.locator('ds-hint ds-popup, ds-hint ds-drawer')).toHaveCount(0)
    await expect(panel(page)).toHaveAttribute('role', 'tooltip')
    await expect(page.locator('ds-hint .hint-content > ds-icon')).toHaveAttribute('name', 'alert-triangle')
  })

  test('should open on keyboard focus without moving focus, hide on Escape and on blur', async ({ page }) => {
    await page.mount(markup())

    await page.keyboard.press('Tab')
    await expect(page.locator('ds-button#x button')).toBeFocused()
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'false')
    await expect(page.locator('ds-hint-title')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('ds-button#x button')).toBeFocused()

    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'false')
    await page.keyboard.press('Tab')
    await expect(page.locator('#after')).toBeFocused()
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'true')
  })

  test('should open on hover, stay while hovered or over the panel, and hide when both are left', async ({ page }) => {
    await page.mount(markup())

    await page.locator('ds-button#x').hover()
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'false')
    await page.waitForTimeout(5000) // no timeout while hovered (WCAG 1.4.13 persistent)
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'false')

    const box = (await panel(page).locator('[part="container"]').boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 })
    await page.waitForTimeout(400)
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'false')

    await page.mouse.move(700, 600)
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'true')
  })

  test(
    'should open a drawer on tap, without a tooltip or dsClick, and return focus once closed',
    { tag: '@touch' },
    async ({ page }) => {
      await page.mount(markup())
      const button = new DsButton(page.locator('ds-button#x'))
      const clicks = await button.el.spyOnEvent('dsClick')
      const drawer = page.locator('ds-hint ds-drawer')

      await button.tap()
      await expect(drawer.getByRole('dialog', { name: 'Bitte Eingaben prüfen' })).toBeVisible()
      await expect(page.locator('ds-hint-text')).toBeVisible()
      await expect(page.locator('ds-hint .hint-title > ds-icon')).toHaveAttribute('name', 'alert-triangle')
      await expect(page.locator('ds-hint > ds-tooltip')).toHaveCount(0)
      await expect(clicks).toHaveReceivedEventTimes(0)

      await page.locator('ds-hint ds-drawer ds-close').tap()
      await expect(drawer).toHaveCount(0)
      await expect(page.locator('ds-button#x button')).toBeFocused()
      await expect(page.locator('ds-hint > ds-tooltip')).toHaveCount(0)
    },
  )

  test('should open a drawer instead of the hover tooltip at the touch breakpoint, also for a mouse', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.mount(markup())
    const button = page.locator('ds-button#x')

    await button.hover()
    await expect(page.locator('ds-hint > ds-tooltip')).toHaveCount(0)

    await button.click()
    await expect(page.locator('ds-hint ds-drawer').getByRole('dialog', { name: 'Bitte Eingaben prüfen' })).toBeVisible()
  })

  // iOS neither focuses nor hovers on tap: a bare touch pointerdown and click, so focus never was on the button
  test('should return focus to the button after the drawer closes, also when the tap did not focus it', async ({
    page,
  }) => {
    await page.mount(markup())
    const button = page.locator('ds-button#x')

    await button.dispatchEvent('pointerdown', { pointerType: 'touch' })
    await button.dispatchEvent('click')
    await expect(page.locator('ds-hint ds-drawer').getByRole('dialog')).toBeVisible()

    await page.locator('ds-hint ds-drawer ds-close').click()
    await expect(page.locator('ds-hint ds-drawer')).toHaveCount(0)
    await expect(page.locator('ds-button#x button')).toBeFocused()
  })

  test('should show the hint state icon in the described disabledInteractive button and remove it with the hint', async ({
    page,
  }) => {
    await page.mount(markup())
    const icon = page.locator('ds-button#x [part="icon-hint"]')

    await expect(icon).toHaveAttribute('name', 'alert-triangle')
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
    await expect(icon).toHaveAttribute('style', /--ds-hint-warning-trigger-color-icon-base/)

    await page.locator('ds-hint').evaluate((el: HTMLDsHintElement) => (el.color = 'danger'))
    await expect(icon).toHaveAttribute('name', 'alert-octagon')
    await page.locator('ds-hint').evaluate((el: HTMLDsHintElement) => (el.color = 'info'))
    await expect(icon).toHaveAttribute('name', 'info-circle')
    await expect(icon).toHaveAttribute('style', /--ds-hint-info-trigger-color-icon-base/)
    await expect(page.getByRole('button', { name: 'Send', exact: true })).toHaveCount(1)

    await page.locator('ds-button#x').evaluate((el: HTMLDsButtonElement) => (el.disabledInteractive = false))
    await expect(icon).toHaveCount(0)
    await page.locator('ds-button#x').evaluate((el: HTMLDsButtonElement) => (el.disabledInteractive = true))
    await expect(icon).toHaveCount(1)

    await page.locator('ds-hint').evaluate(el => el.remove())
    await expect(icon).toHaveCount(0)
  })

  // iOS fires neither focus nor hover on tap, only click — emulated here with a bare click and a bare pointerdown
  test('should open on a bare click and hide on a pointerdown outside', async ({ page }) => {
    await page.mount(markup())

    await page.locator('ds-button#x').dispatchEvent('click')
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'false')

    await page.locator('body').dispatchEvent('pointerdown')
    await expect(panel(page)).toHaveAttribute('aria-hidden', 'true')
  })

  test('should describe the referenced ds-button with word, title and text, never in its name', async ({ page }) => {
    await page.mount(`
      <ds-button id="x" disabled-interactive>Senden</ds-button>
      <ds-hint reference="x" color="danger">
        <ds-hint-title>Bitte Eingaben prüfen</ds-hint-title>
        <ds-hint-text>Alle Felder ausfüllen.</ds-hint-text>
      </ds-hint>`)
    const button = new DsButton(page.locator('ds-button#x'))

    await expect
      .poll(() => button.accessibleNameAndDescription())
      .toEqual({ name: 'Senden', description: 'Fehler: Bitte Eingaben prüfen Alle Felder ausfüllen.' })
  })

  test('should detach and clear the description when the reference is removed or the hint disconnects', async ({
    page,
  }) => {
    await page.mount(markup())
    const button = new DsButton(page.locator('ds-button#x'))
    await expect.poll(async () => (await button.accessibleNameAndDescription()).description).toContain('Bitte')

    await page.locator('ds-hint').evaluate((el: HTMLDsHintElement) => (el.reference = ''))
    await expect.poll(async () => (await button.accessibleNameAndDescription()).description).toBe('')
    await page.locator('ds-button#x').dispatchEvent('click')
    await expect(page.locator('ds-hint ds-tooltip[reference="x"]')).toHaveCount(0)

    await page.locator('ds-hint').evaluate((el: HTMLDsHintElement) => (el.reference = 'x'))
    await expect.poll(async () => (await button.accessibleNameAndDescription()).description).toContain('Bitte')
    await page.locator('ds-hint').evaluate(el => el.remove())
    await expect.poll(async () => (await button.accessibleNameAndDescription()).description).toBe('')
  })

  test('should warn when the text-only hint contains interactive content', async ({ page }) => {
    const messages: string[] = []
    page.on('console', msg => messages.push(msg.text()))
    await page.mount(`
      <ds-button id="x" disabled-interactive>Send</ds-button>
      <ds-hint><ds-hint-text>See <a href="#more">more</a>.</ds-hint-text></ds-hint>`)
    await page.evaluate(() => {
      const w = window as any
      w.DesignSystem = {
        ...w.DesignSystem,
        config: { ...w.DesignSystem?.config, logger: { components: ['hint'], custom: true } },
      }
    })
    await page.locator('ds-hint').evaluate((el: HTMLDsHintElement) => (el.reference = 'x'))

    await expect.poll(() => messages.some(m => m.includes('[hint]') && m.includes('text only'))).toBe(true)
  })
})

const flag = surfaceFlag
const BUTTON = ['--_button-color-text', '--_button-color-background', '--_button-color-border']

test.describe('inverted surface', () => {
  const markup = (extra = '') => `
    <ds-button id="x" disabled-interactive>Send</ds-button>
    <ds-hint ${extra}>
      <ds-hint-title>Title</ds-hint-title>
      <ds-button id="auto" color="secondary">A</ds-button>
    </ds-hint>
    <ds-button id="ref" color="secondary" inverted>A</ds-button>`

  test('should give slotted DS components in the panel their inverted look, not the page around the trigger', async ({
    page,
  }) => {
    await page.mount(markup())
    await new DsHint(page.locator('ds-hint')).clickTrigger()

    await expect.poll(() => flag(page.locator('#auto'))).toBe('inverted')
    await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), BUTTON)
    expect(await flag(page.locator('ds-hint'))).toBe('')
  })

  test('should pass the flag through the tooltip panel in reference mode', async ({ page }) => {
    await page.mount(markup('reference="x"'))
    await page.locator('ds-button#x').hover()

    await expect.poll(() => flag(page.locator('#auto'))).toBe('inverted')
    await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), BUTTON)
  })

  test('should pass the flag to the drawer content, not the drawer', { tag: '@touch' }, async ({ page }) => {
    await page.mount(markup())
    await page.locator('ds-hint [part="trigger"]').tap()
    await expect(page.locator('ds-hint ds-drawer').getByRole('dialog')).toBeVisible()

    await expect.poll(() => flag(page.locator('#auto'))).toBe('inverted')
    expect(await flag(page.locator('ds-hint ds-drawer'))).toBe('')
  })
})
