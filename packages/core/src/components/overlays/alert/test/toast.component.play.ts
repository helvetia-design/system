import { DsToast, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.mount(`
      <ds-toast heading="My Toast" action="Action" closable>This is a Toast content!</ds-toast>
      <button id="outside">Outside</button>
    `)
    await expect(page.locator('ds-toast')).toHaveClass(/is-visible/)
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

  test('should pause on hover and resume when the pointer leaves', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const pauseSpy = await component.el.spyOnEvent('dsDidPause')
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.el.hover()
    await expect(component.el).toHaveClass(/is-paused/)
    expect(pauseSpy).toHaveReceivedEventTimes(1)

    await page.locator('#outside').hover()
    await expect(component.el).not.toHaveClass(/is-paused/)
    expect(resumeSpy).toHaveReceivedEventTimes(1)
  })

  test('should stay paused when the pointer leaves while focus is inside', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.action.locator('button').focus()
    await component.el.hover()
    await page.locator('#outside').hover()

    await expect(component.el).toHaveClass(/is-paused/)
    expect(resumeSpy).toHaveReceivedEventTimes(0)
  })

  test('should stay paused when focus leaves while the pointer hovers', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.el.hover()
    await component.action.locator('button').focus()
    await page.locator('#outside').focus()

    await expect(component.el).toHaveClass(/is-paused/)
    expect(resumeSpy).toHaveReceivedEventTimes(0)
  })

  test('should stay paused when focus moves from the action to the close button', async ({ page }) => {
    const component = new DsToast(page.locator('ds-toast'))
    const resumeSpy = await component.el.spyOnEvent('dsDidResume')

    await component.action.locator('button').focus()
    await component.close.el.locator('button').focus()

    await expect(component.el).toHaveClass(/is-paused/)
    await expect(component.close.el.locator('button')).toBeFocused()
    expect(resumeSpy).toHaveReceivedEventTimes(0)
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
    await page.mount(`<ds-toast heading="My Heading" action="Undo" closable>The message</ds-toast>`)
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

  test('should fall back to h2 for an invalid heading-level', async ({ page }) => {
    await page.mount(`<ds-toast heading="H" heading-level="div">Message</ds-toast>`)
    const component = new DsToast(page.locator('ds-toast'))

    expect(await component.heading.evaluate(el => el.tagName)).toBe('H2')
  })
})

test.describe('motion', () => {
  test('a consumer --toast-animation-transition keeps its easing when visible', async ({ page }) => {
    await page.mount(`<ds-toast heading="T" style="--toast-animation-transition: opacity 1s linear">Content</ds-toast>`)
    await expect(page.locator('ds-toast')).toHaveClass(/is-visible/)
    await expect(page.locator('ds-toast')).toHaveCSS('transition-timing-function', 'linear')
  })
})
