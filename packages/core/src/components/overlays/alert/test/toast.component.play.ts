import { DsToast, expect, test } from '@helvetia-design/playwright'
import { COLOR_ICONS, UNSAFE_SVG } from './alert-icons'

test.describe('component', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.mount(`
      <ds-toast heading="My Toast" action="Action" closable>This is a Toast content!</ds-toast>
      <button id="outside">Outside</button>
    `)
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

    expect(spy).toHaveReceivedEventTimes(1)
  })

  test('Should fire dsActionClick event', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const spy = await component.el.spyOnEvent('dsActionClick')

    await component.clickAction()

    expect(spy).toHaveReceivedEventTimes(1)
  })

  test('Should pause on focus and resume when focus leaves', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const pauseSpy = await component.el.spyOnEvent('dsDidPause')
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.action.locator('button').focus()
    await expect(component.el).toHaveClass(/is-paused/)
    expect(pauseSpy).toHaveReceivedEventTimes(1)

    await page.locator('#outside').focus()
    await expect(component.el).not.toHaveClass(/is-paused/)
    expect(resumeSpy).toHaveReceivedEventTimes(1)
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
    await expect(region).toHaveAttribute('aria-live', 'assertive')
    await expect(region.locator('ds-close, #action')).toHaveCount(0)
    await expect(component.close.el).toBeVisible()
    await expect(component.action).toBeVisible()
    const snapshot = await region.ariaSnapshot()
    expect(snapshot).toMatch(/My Heading/)
    expect(snapshot).toMatch(/The message/)
  })

  for (const color of ['danger', 'warning'] as const) {
    test(`should announce ${color} assertively`, async ({ page }) => {
      await page.mount(`<ds-toast color="${color}" heading="H">Message</ds-toast>`)
      const region = new DsToast(page.locator('ds-toast')).liveRegion

      await expect(region).toHaveAttribute('role', 'alert')
      await expect(region).toHaveAttribute('aria-live', 'assertive')
    })
  }

  for (const color of [undefined, 'primary', 'info', 'success'] as const) {
    test(`should announce ${color ?? 'a toast without color'} politely`, async ({ page }) => {
      await page.mount(`<ds-toast ${color ? `color="${color}"` : ''} heading="H">Message</ds-toast>`)
      const region = new DsToast(page.locator('ds-toast')).liveRegion

      await expect(region).toHaveAttribute('role', 'status')
      await expect(region).toHaveAttribute('aria-live', 'polite')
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

  test('should show the bell icon without color', async ({ page }) => {
    await page.mount(`<ds-toast heading="H">Message</ds-toast>`)

    await expect(page.locator('ds-toast [part="icon"]')).toHaveAttribute('name', 'bell')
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
