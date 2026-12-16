import { DsToast, expect, mountAnimated, recordMotion, test } from '@helvetia-design/playwright'
import type { Locator } from '@playwright/test'

// The close label is localized (de: "Schliessen"), so read the real accessible name instead of matching /close/.
const accessibleName = async (button: Locator) => (await button.ariaSnapshot()).match(/button "(.+?)"/)![1]
const count = (text: string, part: string) => text.split(part).length - 1

test('basic', async ({ page, a11y }) => {
  await page.mount(` <ds-toast heading="Information"> Your changes have been saved. </ds-toast>`)
  await a11y('ds-toast')
})

test.describe('colors', () => {
  const COLORS = ['base', 'danger', 'warning', 'success', 'info'] as const
  COLORS.forEach(color => {
    test(color, async ({ page, a11y }) => {
      await page.mount(`<ds-toast color="${color}" heading="Information">Your changes have been saved.</ds-toast>`)
      await a11y(`ds-toast`)
    })
  })
})

test.describe('live region', () => {
  test('closable with action', async ({ page, a11y }) => {
    await page.mount(`<ds-toast closable action="Undo" heading="Information">Your changes have been saved.</ds-toast>`)
    await a11y('ds-toast')
  })

  // role="alert" is for danger only; every other toast is a polite status (ADR 0055).
  const ROLE_CASES = [
    { color: undefined, role: 'status' },
    { color: 'danger', role: 'alert' },
  ] as const

  ROLE_CASES.forEach(({ color, role }) => {
    test(`${color ?? 'default'}: region is ${role} and excludes close and action`, async ({ page }) => {
      const colorAttr = color ? ` color="${color}"` : ''
      await page.mount(
        `<ds-toast${colorAttr} closable action="Undo" heading="Information">Your changes have been saved.</ds-toast>`,
      )
      const component = new DsToast(page.locator('ds-toast'))
      const region = component.liveRegion
      const closeName = await accessibleName(component.el.locator('ds-close').getByRole('button'))

      await expect(component.el).not.toHaveAttribute('role')
      await expect(region).toHaveCount(1)
      await expect(region).toHaveAttribute('role', role)
      await expect(region.getByRole('status')).toHaveCount(0)
      await expect(region.getByRole('alert')).toHaveCount(0)
      const snapshot = await region.ariaSnapshot()
      expect(snapshot).toMatch(/Information/)
      expect(snapshot).toMatch(/Your changes have been saved/)
      expect(snapshot).not.toContain(closeName)
      expect(snapshot).not.toMatch(/Undo/)
      await expect(component.el.getByRole('button', { name: closeName })).toHaveCount(1)
      await expect(component.el.getByRole('button', { name: 'Undo' })).toHaveCount(1)
    })
  })

  test('close tooltip stays hidden (F8)', async ({ page }) => {
    await page.mount(`<ds-toast closable heading="Information">Your changes have been saved.</ds-toast>`)
    const component = new DsToast(page.locator('ds-toast'))
    const closeName = await accessibleName(component.el.locator('ds-close').getByRole('button'))

    await expect(component.el.locator('ds-close ds-tooltip')).toHaveAttribute('aria-hidden', 'true')
    expect(count(await component.el.ariaSnapshot(), closeName)).toBe(1)
  })
})

/**
 * MOTION — under reduced motion the toast fades in place (2.3.3)
 * ─────────────────────────────────────────────────────
 * Removal timing and the toast countdown are covered by alert-container.component.play.ts › motion.
 */

test.describe('motion', () => {
  const MOTION_CASES = [
    { reducedMotion: 'reduce', slides: false },
    { reducedMotion: 'no-preference', slides: true },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, slides }) => {
    test(`${reducedMotion}: toast ${slides ? 'slides' : 'fades without sliding'} in`, async ({ page, a11y }) => {
      await page.emulateMedia({ reducedMotion })
      await mountAnimated(page, `<ds-alert-container type="toast"></ds-alert-container>`)
      const motion = recordMotion(page)
      await page
        .locator('ds-alert-container')
        .evaluate((el: HTMLDsAlertContainerElement) =>
          el.addAlert({ heading: 'Saved', message: 'Your changes have been saved.', duration: 'infinite' } as any),
        )
      const motions = await motion
      expect(motions).toContain('opacity')
      expect(motions.includes('transform')).toBe(slides)
      await expect(page.locator('ds-toast')).toBeVisible()
      await a11y('ds-alert-container')
    })
  })
})

test.describe('keyboard', () => {
  const MARKUP = `
    <button id="before">Before</button>
    <ds-toast closable action="Undo" heading="Information">Your changes have been saved.</ds-toast>
    <button id="after">After</button>
  `

  test('Tab reaches action then close, then leaves the toast', async ({ page }) => {
    await page.mount(MARKUP)
    const component = new DsToast(page.locator('ds-toast'))

    await page.locator('#before').focus()
    await page.keyboard.press('Tab')
    await expect(component.action.getByRole('button', { name: 'Undo' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(component.el.locator('ds-close').getByRole('button')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('#after')).toBeFocused()
  })

  for (const key of ['Enter', ' '] as const) {
    test(`close button activates with ${key === ' ' ? 'Space' : key}`, async ({ page }) => {
      await page.mount(MARKUP)
      const component = new DsToast(page.locator('ds-toast'))
      const closeSpy = await component.el.spyOnEvent('dsCloseClick')

      await component.el.locator('ds-close').getByRole('button').focus()
      await page.keyboard.press(key)
      await expect(closeSpy).toHaveReceivedEventTimes(1)
    })

    test(`action button activates with ${key === ' ' ? 'Space' : key}`, async ({ page }) => {
      await page.mount(MARKUP)
      const component = new DsToast(page.locator('ds-toast'))
      const actionSpy = await component.el.spyOnEvent('dsActionClick')

      await component.action.getByRole('button', { name: 'Undo' }).focus()
      await page.keyboard.press(key)
      await expect(actionSpy).toHaveReceivedEventTimes(1)
    })
  }

  test('Escape does not close the toast', async ({ page }) => {
    await page.mount(MARKUP)
    const component = new DsToast(page.locator('ds-toast'))
    const closeSpy = await component.el.spyOnEvent('dsCloseClick')

    await component.el.locator('ds-close').getByRole('button').focus()
    await page.keyboard.press('Escape')
    await expect(closeSpy).toHaveReceivedEventTimes(0)
  })

  test('focus inside pauses auto-dismiss; leaving resumes it (2.2.1)', async ({ page }) => {
    await page.mount(`<ds-alert-container type="toast"></ds-alert-container><button id="after">After</button>`)
    const container = page.locator('ds-alert-container')
    await container.evaluate((el: HTMLDsAlertContainerElement) =>
      el.addAlert({ heading: 'Information', message: 'Saved.', closable: true, duration: 1000 } as any),
    )
    const toast = container.locator('ds-toast')
    await expect(toast).toHaveClass(/is-visible/)

    await toast.locator('ds-close').getByRole('button').focus()
    // well past duration (1000ms) + exit animation (300ms): a running timer would have removed it
    await page.waitForTimeout(2500)
    await expect(toast).toHaveCount(1)

    await page.locator('#after').focus()
    await expect(toast).toHaveCount(0, { timeout: 5000 })
  })
})

test('inverted surface: slotted DS components', async ({ page, a11y }) => {
  await page.mount(`<ds-toast heading="Information">
      <ds-heading level="h5">Heading</ds-heading>
      <ds-text>Text with <a class="ds-link" href="#x">a link</a>.</ds-text>
      <ds-text invalid>Invalid</ds-text>
      <ds-icon name="edit" invalid></ds-icon>
      <ul class="unordered-list"><li>Native list item</li></ul>
      <ds-divider></ds-divider>
      <ds-icon name="edit"></ds-icon>
      <ds-tag closable>Tag</ds-tag>
      <ds-button>Primary</ds-button>
      <ds-button color="secondary"><ds-text inline>Slotted</ds-text></ds-button>
      <ds-button color="tertiary">Tertiary</ds-button>
      <ds-button color="link">Link</ds-button>
    </ds-toast>`)
  await a11y('ds-toast')
})
