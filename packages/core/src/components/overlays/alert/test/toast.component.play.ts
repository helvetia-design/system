import { mountAnimated, DsToast, expect, expectSameComputedStyle, surfaceFlag, test } from '@helvetia-design/playwright'
import { COLOR_ICONS, UNSAFE_SVG } from './alert-icons'

test.describe('component', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.mount(`
      <ds-toast heading="My Toast" action="Action" closable>This is a Toast content!</ds-toast>
      <button id="outside">Outside</button>
    `)
    await expect(page.locator('ds-toast')).toHaveClass(/is-visible/)
  })

  test('Should have content', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))

    await component.assertToBeVisible()
    await component.assertToHaveHeading('My Toast')
    await component.assertToContainText('This is a Toast')
  })

  test('Should fire dsCloseClick event', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const spy = await component.el.spyOnEvent('dsCloseClick')

    await component.clickClose()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('Should fire dsActionClick event', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const spy = await component.el.spyOnEvent('dsActionClick')

    await component.clickAction()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('Should pause on focus and resume when focus leaves', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const pauseSpy = await component.el.spyOnEvent('dsDidPause')
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.action.locator('button').focus()
    await expect(component.el).toHaveClass(/is-paused/)
    await expect(pauseSpy).toHaveReceivedEventTimes(1)

    await page.locator('#outside').focus()
    await expect(component.el).not.toHaveClass(/is-paused/)
    await expect(resumeSpy).toHaveReceivedEventTimes(1)
  })

  test('should pause on hover and resume when the pointer leaves', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const pauseSpy = await component.el.spyOnEvent('dsDidPause')
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.el.hover()
    await expect(component.el).toHaveClass(/is-paused/)
    await expect(pauseSpy).toHaveReceivedEventTimes(1)

    await page.locator('#outside').hover()
    await expect(component.el).not.toHaveClass(/is-paused/)
    await expect(resumeSpy).toHaveReceivedEventTimes(1)
  })

  test('should stay paused when the pointer leaves while focus is inside', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.action.locator('button').focus()
    await component.el.hover()
    await page.locator('#outside').hover()

    await expect(component.el).toHaveClass(/is-paused/)
    await expect(resumeSpy).toHaveReceivedEventTimes(0)
  })

  test('should stay paused when focus leaves while the pointer hovers', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.el.hover()
    await component.action.locator('button').focus()
    await page.locator('#outside').focus()

    await expect(component.el).toHaveClass(/is-paused/)
    await expect(resumeSpy).toHaveReceivedEventTimes(0)
  })

  test('should stay paused when focus moves from the action to the close button', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.action.locator('button').focus()
    await component.close.el.locator('button').focus()

    await expect(component.el).toHaveClass(/is-paused/)
    await expect(component.close.el.locator('button')).toBeFocused()
    await expect(resumeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('component with actionHref', () => {
  test('Should navigate when clicking the action', async ({ page }) => {
    await page.mount(
      `<ds-toast heading="My Toast" action="Open" action-href="#details">This is a Toast content!</ds-toast>`,
    )
    const component = new DsToast(page.locator('ds-toast'))

    const popupPromise = page.waitForEvent('popup')

    await component.clickAction()

    const popup = await popupPromise
    await expect(popup).toHaveURL(/#details$/)
  })
})

test.describe('headingLevel', () => {
  test('should render the heading as h2 by default', async ({ page }) => {
    await page.mount(`<ds-toast heading="H">Message</ds-toast>`)

    await expect(page.getByRole('heading', { level: 2, name: 'H' })).toBeVisible()
  })

  test('should render the heading with the given headingLevel', async ({ page }) => {
    await page.mount(`<ds-toast heading="H" heading-level="h3">Message</ds-toast>`)

    await expect(page.getByRole('heading', { level: 3, name: 'H' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0)
  })

  test('should keep the heading size the same for every headingLevel', async ({ page }) => {
    const sizes: string[] = []
    for (const level of ['', 'h1', 'h4', 'span']) {
      await page.mount(`<ds-toast heading="H" ${level ? `heading-level="${level}"` : ''}>Message</ds-toast>`)
      sizes.push(
        await page.locator('ds-toast [part="heading"]').evaluate(el => {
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
    await page.mount(`<ds-toast color="danger" heading="My Heading" action="Undo" closable>The message</ds-toast>`)
    const component = new DsToast(page.locator('ds-toast'))
    const region = component.liveRegion

    await expect(component.el).not.toHaveAttribute('role')
    await expect(region).toHaveCount(1)
    await expect(region).toHaveAttribute('part', 'content')
    await expect(region).toHaveAttribute('role', 'alert')
    await expect(region.locator('ds-close, #action')).toHaveCount(0)
    await expect(component.close.el).toBeVisible()
    await expect(component.action).toBeVisible()
    const snapshot = await region.ariaSnapshot()
    expect(snapshot).toMatch(/My Heading/)
    expect(snapshot).toMatch(/The message/)
  })

  // role="alert" is for danger only; every other toast is a polite status (ADR 0055)
  test('should announce danger as an alert', async ({ page }) => {
    await page.mount(`<ds-toast color="danger" heading="H">Message</ds-toast>`)

    await expect(new DsToast(page.locator('ds-toast')).liveRegion).toHaveAttribute('role', 'alert')
  })

  for (const color of [undefined, 'primary', 'info', 'success', 'warning'] as const) {
    test(`should announce ${color ?? 'a toast without color'} as a status`, async ({ page }) => {
      await page.mount(`<ds-toast ${color ? `color="${color}"` : ''} heading="H">Message</ds-toast>`)

      await expect(new DsToast(page.locator('ds-toast')).liveRegion).toHaveAttribute('role', 'status')
    })
  }

  test('should fall back to h2 for an invalid heading-level', async ({ page }) => {
    await page.mount(`<ds-toast heading="H" heading-level="div">Message</ds-toast>`)
    const component = new DsToast(page.locator('ds-toast'))

    expect(await component.heading.evaluate(el => el.tagName)).toBe('H2')
  })
})

test.describe('icon', () => {
  for (const [color, name] of COLOR_ICONS) {
    test(`should show the ${name} icon for ${color}`, async ({ page }) => {
      await page.mount(`<ds-toast color="${color}" heading="H">Message</ds-toast>`)

      await expect(page.locator('ds-toast [part="icon"]')).toHaveAttribute('name', name)
    })
  }

  test('should show the info icon without color', async ({ page }) => {
    await page.mount(`<ds-toast heading="H">Message</ds-toast>`)

    await expect(page.locator('ds-toast [part="icon"]')).toHaveAttribute('name', 'info-circle')
  })

  test('should prefer the icon prop over the color icon', async ({ page }) => {
    await page.mount(`<ds-toast color="danger" icon="star" heading="H">Message</ds-toast>`)

    await expect(page.locator('ds-toast [part="icon"]')).toHaveAttribute('name', 'star')
  })

  test('should sanitise the svg prop', async ({ page }) => {
    await page.mount(`<ds-toast heading="H">Message</ds-toast>`)
    await page.locator('ds-toast').evaluate((el: HTMLDsToastElement, svg: string) => {
      el.svg = svg
    }, UNSAFE_SVG)

    const icon = page.locator('ds-toast [part="icon"]')
    await expect(icon).not.toHaveAttribute('name', /.+/)
    const svg = await icon.evaluate((el: HTMLDsIconElement) => el.svg)
    expect(svg).toContain('<path')
    expect(svg).not.toContain('onload')
    expect(svg).not.toContain('<script')
    expect(await page.evaluate(() => (window as any).__pwned)).toBeUndefined()
  })
})

test.describe('motion', () => {
  test('a consumer --toast-animation-transition keeps its easing when visible', async ({ page }) => {
    await page.mount(`<ds-toast heading="T" style="--toast-animation-transition: opacity 1s linear">Content</ds-toast>`)
    await expect(page.locator('ds-toast')).toHaveClass(/is-visible/)
    await expect(page.locator('ds-toast')).toHaveCSS('transition-timing-function', 'linear')
  })
})

test.describe('state defaults', () => {
  test('should render the info-circle icon in a status region without word or close by default', async ({ page }) => {
    await page.mount(`<ds-toast heading="H">Message</ds-toast>`)
    const toast = page.locator('ds-toast')

    await expect(toast.locator('#icon')).toHaveAttribute('name', 'info-circle')
    await expect(toast.locator('#content')).toHaveAttribute('role', 'status')
    await expect(toast.locator('#content')).not.toHaveAttribute('aria-live')
    await expect(toast.locator('.sr-only')).toHaveCount(0)
    await expect(toast.locator('ds-close')).toHaveCount(0)
  })
})

test.describe('state icon', () => {
  const ICONS = { info: 'info-circle', success: 'check-circle', warning: 'alert-triangle', danger: 'alert-octagon' }
  for (const [color, icon] of Object.entries(ICONS)) {
    test(`should render ${icon} for color ${color}`, async ({ page }) => {
      await page.mount(`<ds-toast heading="H" color="${color}">Message</ds-toast>`)

      await expect(page.locator('ds-toast #icon')).toHaveAttribute('name', icon)
    })
  }

  test('should let the icon prop override the state icon', async ({ page }) => {
    await page.mount(`<ds-toast heading="H" color="danger" icon="bell">Message</ds-toast>`)

    await expect(page.locator('ds-toast #icon')).toHaveAttribute('name', 'bell')
  })
})

test.describe('danger', () => {
  test('should announce urgently and always show the close button', async ({ page }) => {
    await page.mount(`<ds-toast heading="H" color="danger">Message</ds-toast>`)
    const toast = page.locator('ds-toast')

    await expect(toast.locator('#content')).toHaveAttribute('role', 'alert')
    await expect(toast.locator('[part="close"]')).toBeVisible()
    await expect(toast).toHaveClass(/is-closable/)
  })
})

test.describe('state border', () => {
  const pseudo = (page: any, prop: string, which: '::before' | '::after') =>
    page
      .locator('ds-toast')
      .evaluate((el: Element, [p, w]: string[]) => getComputedStyle(el, w)[p as any], [prop, which])
  const token = (page: any, name: string, prop: 'backgroundColor' | 'height') =>
    page.evaluate(
      ([n, p]: string[]) => {
        const probe = document.createElement('span')
        probe.style[p as 'height'] = `var(--ds-toast-${n})`
        document.body.append(probe)
        const v = getComputedStyle(probe)[p as 'height']
        probe.remove()
        return v
      },
      [name, prop],
    )

  for (const markup of [
    `<ds-toast heading="H" color="danger">Message</ds-toast>`,
    `<ds-toast heading="H" color="success" action="Undo" duration="3000">Message</ds-toast>`,
  ]) {
    test(`should show a static full-width border in the state color: ${markup.slice(0, 40)}`, async ({ page }) => {
      await page.mount(markup)
      const color = markup.includes('danger') ? 'danger' : 'success'

      await expect(page.locator('ds-toast')).not.toHaveClass(/has-progress-bar/)
      // the bar is a bottom strip of a toast-sized gradient layer: `<color> <height>` hard stop
      const height = await token(page, 'progress-height', 'height')
      expect(await pseudo(page, 'backgroundImage', '::before')).toContain(
        `${await token(page, `${color}-progress-bar-color-background`, 'backgroundColor')} ${height}`,
      )
    })
  }

  test('should let the progress bar replace the border when the toast is timed', async ({ page }) => {
    await mountAnimated(page, `<ds-toast heading="H" color="info" duration="5000">Message</ds-toast>`)

    await expect(page.locator('ds-toast')).toHaveClass(/has-progress-bar/)
    const height = await token(page, 'progress-height', 'height')
    expect(await pseudo(page, 'backgroundImage', '::before')).toContain(
      `${await token(page, 'info-progress-track-color-background', 'backgroundColor')} ${height}`,
    )
    expect(await pseudo(page, 'backgroundImage', '::after')).toContain(
      `${await token(page, 'info-progress-bar-color-background', 'backgroundColor')} ${height}`,
    )
  })
})

test.describe('action', () => {
  test('should show the close button and inverted controls', async ({ page }) => {
    await page.mount(`<ds-toast heading="H" action="Undo">Message</ds-toast>`)
    const toast = page.locator('ds-toast')

    await expect(toast.locator('ds-close')).toHaveClass(/is-inverted/)
    await expect(toast.locator('#action')).toHaveClass(/is-inverted/)
  })
})

test.describe('live region ordering', () => {
  test('should render the content empty first and fill it after load with the localised state word', async ({
    page,
  }) => {
    await page.mount(`<div id="host"></div>`)
    const before = await page.evaluate(async () => {
      const el = document.createElement('ds-toast') as HTMLDsToastElement
      el.heading = 'Speichern'
      el.color = 'danger'
      el.textContent = 'Nicht möglich'
      document.getElementById('host')!.appendChild(el)
      await el.componentOnReady()
      return el.shadowRoot!.querySelector('#content')!.children.length
    })
    expect(before).toBe(0)

    const content = page.locator('ds-toast #content')
    await expect(content).toContainText('Speichern')
    await expect(content.locator('.sr-only')).toHaveText('Fehler: ')
    expect(await content.evaluate(el => el.firstElementChild!.classList.contains('sr-only'))).toBe(true)
  })

  test('should use the configured language for the state word', async ({ page }) => {
    await page.mount(`<ds-root language="en"><ds-toast heading="H" color="success">Done</ds-toast></ds-root>`)

    await expect(page.locator('ds-toast .sr-only')).toHaveText('Success: ')
  })
})

const flag = surfaceFlag
const BUTTON = ['--_button-color-text', '--_button-color-background', '--_button-color-border']

test.describe('inverted surface', () => {
  test('should give slotted DS components their inverted look', async ({ page }) => {
    await page.mount(`
      <ds-toast heading="My Toast"><ds-button id="auto" color="secondary">A</ds-button></ds-toast>
      <ds-button id="ref" color="secondary" inverted>A</ds-button>
    `)

    await expect.poll(() => flag(page.locator('#auto'))).toBe('inverted')
    await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), BUTTON)
  })

  test('should not invert its content in forced colors, where the surface is repainted with Canvas', async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<ds-toast heading="My Toast"><ds-button id="auto" color="secondary">A</ds-button></ds-toast>`)

    await expect.poll(() => flag(page.locator('#auto'))).toBe('default')
  })
})
