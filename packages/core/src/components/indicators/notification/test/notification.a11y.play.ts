import { DsNotification, expect, test } from '@helvetia-design/playwright'
import type { Locator } from '@playwright/test'

// The close label is localized (de: "Schliessen"), so read the real accessible name instead of matching /close/.
const accessibleName = async (button: Locator) => (await button.ariaSnapshot()).match(/button "(.+?)"/)![1]
const count = (text: string, part: string) => text.split(part).length - 1

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-notification heading="Heading">Your changes have been saved.</ds-notification>`)
  await a11y('ds-notification')
})

test.describe('colors', () => {
  const COLORS = ['default', 'info', 'success', 'warning', 'danger'] as const

  // WCAG relative-luminance ratio of an element's color against the flattened section background.
  const ratio = (el: Element, bgEl: Element) => {
    const parse = (v: string) => (v.match(/[\d.]+/g) ?? []).map(Number)
    const lum = (c: number[]) => {
      const [r, g, b] = c.slice(0, 3).map(v => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    // Flatten the background over white (the page canvas), then the text over that.
    const over = (fg: number[], bg: number[]) =>
      fg.slice(0, 3).map((v, i) => v * (fg[3] ?? 1) + bg[i] * (1 - (fg[3] ?? 1)))
    const bgc = parse(getComputedStyle(bgEl).backgroundColor)
    const backdrop = over(bgc.length === 3 ? [...bgc, 1] : bgc, [255, 255, 255])
    const fgc = parse(getComputedStyle(el).color)
    const flat = over(fgc.length === 3 ? [...fgc, 1] : fgc, backdrop)
    const [hi, lo] = [lum(flat), lum(backdrop)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }

  COLORS.forEach(color => {
    test(color, async ({ page, a11y }) => {
      await page.mount(
        `<ds-notification color="${color}" heading="Heading">Your changes have been saved.</ds-notification>`,
      )
      await a11y(`ds-notification`)
    })

    test(`${color} heading and text contrast >= 4.5:1`, async ({ page }) => {
      await page.mount(
        `<ds-notification color="${color}" heading="Heading">Your changes have been saved.</ds-notification>`,
      )
      const section = page.locator('ds-notification #notification')
      const heading = page.locator('ds-notification h2')
      const r = await section.evaluate(
        (sec, args) => {
          const fn = new Function('return ' + args.fn)() as typeof ratio
          const h = sec.querySelector('h2')!
          return { heading: fn(h, sec), text: fn(sec, sec) }
        },
        { fn: ratio.toString() },
      )
      test.info().annotations.push({ type: `contrast:${color}`, description: JSON.stringify(r) })
      await expect(heading).toBeVisible()
      expect(r.heading).toBeGreaterThanOrEqual(4.5)
      expect(r.text).toBeGreaterThanOrEqual(4.5)
    })

    test(`${color} status icon is decorative (hidden from AT)`, async ({ page }) => {
      await page.mount(
        `<ds-notification color="${color}" heading="Heading">Your changes have been saved.</ds-notification>`,
      )
      const icon = page.locator('ds-notification #notification > ds-icon')
      if (color === 'default' || color.startsWith('outline-')) {
        // Default and outline keep the CSS mask bell: no element, nothing for AT.
        await expect(icon).toHaveCount(0)
        return
      }
      await expect(icon).toHaveCount(1)
      await expect(icon).toHaveAttribute('aria-hidden', 'true')
      const snapshot = await page.locator('ds-notification').ariaSnapshot()
      expect(snapshot).not.toMatch(/img/)
      expect(snapshot).toMatch(/Heading/)
    })
  })

  test('no-icon omits the status icon', async ({ page }) => {
    await page.mount(`<ds-notification color="danger" no-icon heading="Heading">Message</ds-notification>`)
    await expect(page.locator('ds-notification #notification > ds-icon')).toHaveCount(0)
  })
})

test.describe('live region', () => {
  test('closable status', async ({ page, a11y }) => {
    await page.mount(`<ds-notification closable heading="Heading">Your changes have been saved.</ds-notification>`)
    await a11y('ds-notification')
  })

  test('closable alert', async ({ page, a11y }) => {
    await page.mount(
      `<ds-notification closable alert heading="Heading">Your changes have been saved.</ds-notification>`,
    )
    await a11y('ds-notification')
  })

  test('heading-level h3', async ({ page, a11y }) => {
    await page.mount(
      `<ds-notification heading="Heading" heading-level="h3">Your changes have been saved.</ds-notification>`,
    )
    await a11y('ds-notification')
  })

  test('alert prop makes the region alert/assertive', async ({ page }) => {
    await page.mount(`<ds-notification closable alert heading="Heading">Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))

    await expect(dsNotification.el).not.toHaveAttribute('role')
    await expect(dsNotification.liveRegion).toHaveCount(1)
    await expect(dsNotification.liveRegion).toHaveAttribute('role', 'alert')
    await expect(dsNotification.liveRegion).toHaveAttribute('aria-live', 'assertive')
  })

  test('close button is outside the region and the tooltip stays hidden (F8)', async ({ page }) => {
    await page.mount(`<ds-notification closable heading="Heading">Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))
    const region = dsNotification.liveRegion
    const closeName = await accessibleName(dsNotification.el.locator('ds-close').getByRole('button'))

    await expect(region).toHaveAttribute('role', 'status')
    const snapshot = await region.ariaSnapshot()
    expect(snapshot).toMatch(/Heading/)
    expect(snapshot).toMatch(/Message/)
    expect(snapshot).not.toContain(closeName)
    await expect(region.getByRole('status')).toHaveCount(0)
    await expect(region.getByRole('alert')).toHaveCount(0)
    await expect(dsNotification.el.locator('ds-close ds-tooltip')).toHaveAttribute('aria-hidden', 'true')
    expect(count(await dsNotification.el.ariaSnapshot(), closeName)).toBe(1)
  })
})

test.describe('inverted surface: slotted DS components', () => {
  for (const color of ['default', 'danger', 'outline-default']) {
    test(color, async ({ page, a11y }) => {
      await page.mount(`<ds-notification heading="Information" color="${color}">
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
    </ds-notification>`)
      await a11y('ds-notification')
    })
  }
})
