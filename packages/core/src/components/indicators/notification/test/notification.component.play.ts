import { DsNotification, expect, expectSameComputedStyle, surfaceFlag, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-notification>Notification message</ds-notification>
    `)

    const dsNotification = new DsNotification(page.locator('ds-notification'))

    await dsNotification.assertToBeVisible()
    await dsNotification.assertToContainText('Notification message')
  })

  test('should fire dsCloseClick event', async ({ page }) => {
    await page.mount(`
      <ds-notification closable>Notification message</ds-notification>
    `)

    const dsNotification = new DsNotification(page.locator('ds-notification'))
    const spy = await dsNotification.el.spyOnEvent('dsCloseClick')

    await dsNotification.clickClose()

    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail(null)
  })

  test('should render the heading as h2 by default', async ({ page }) => {
    await page.mount(`<ds-notification heading="H">Message</ds-notification>`)

    await expect(page.getByRole('heading', { level: 2, name: 'H' })).toBeVisible()
  })

  test('should render the heading with the given headingLevel', async ({ page }) => {
    await page.mount(`<ds-notification heading="H" heading-level="h3">Message</ds-notification>`)

    await expect(page.getByRole('heading', { level: 3, name: 'H' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(0)
  })

  test('should keep the heading size the same for every headingLevel', async ({ page }) => {
    const sizes: string[] = []
    for (const level of ['', 'h1', 'h4', 'span']) {
      await page.mount(
        `<ds-notification heading="H" ${level ? `heading-level="${level}"` : ''}>Message</ds-notification>`,
      )
      sizes.push(
        await page.locator('ds-notification [part="heading"]').evaluate(el => {
          const s = getComputedStyle(el)
          return [s.fontSize, s.lineHeight, s.fontWeight].join('|')
        }),
      )
    }

    expect(new Set(sizes).size).toBe(1)
  })
})

test.describe('color', () => {
  const states = { info: 'info-circle', success: 'check-circle', warning: 'alert-triangle', danger: 'alert-octagon' }

  for (const [color, icon] of Object.entries(states)) {
    test(`should render the ${icon} status icon for color ${color}`, async ({ page }) => {
      await page.mount(`<ds-notification color="${color}">Message</ds-notification>`)

      await expect(page.locator('ds-notification ds-icon')).toHaveAttribute('name', icon)
    })
  }

  test('should keep the bell (no status icon) for default and unset color', async ({ page }) => {
    await page.mount(
      `<ds-notification>Message</ds-notification><ds-notification color="default">Message</ds-notification>`,
    )

    await expect(page.locator('ds-notification ds-icon')).toHaveCount(0)
  })

  test('should render no status icon with noIcon', async ({ page }) => {
    await page.mount(`<ds-notification color="danger" no-icon>Message</ds-notification>`)

    await expect(page.locator('ds-notification ds-icon')).toHaveCount(0)
  })

  const words = { info: 'Information', success: 'Erfolg', warning: 'Warnung', danger: 'Fehler' }

  for (const [color, word] of Object.entries(words)) {
    test(`should announce the state word "${word}" inside the live region for color ${color}`, async ({ page }) => {
      await page.mount(`<ds-notification color="${color}" heading="H">Message</ds-notification>`)

      await expect(page.locator('ds-notification .ds-notification-body[role]')).toContainText(`${word}: H`)
    })
  }

  test('should not announce a state word for default and unset color', async ({ page }) => {
    await page.mount(`<ds-notification color="default">Message</ds-notification>`)

    await expect(page.locator('ds-notification .sr-only')).toHaveCount(0)
  })

  test('should fall back to the default look and bell for an invalid color', async ({ page }) => {
    await page.mount(
      `<ds-notification id="bad" color="bogus">Message</ds-notification><ds-notification id="def">Message</ds-notification>`,
    )

    const look = (id: string) =>
      page.locator(`#${id} #notification`).evaluate(el => {
        const s = getComputedStyle(el)
        return [s.backgroundColor, s.borderTopColor, s.borderTopWidth].join('|')
      })
    expect(await look('bad')).toBe(await look('def'))
    await expect(page.locator('#bad ds-icon')).toHaveCount(0)
  })

  test('should draw the status icon in the text color under forced colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<ds-notification color="danger" heading="H">Message</ds-notification>`)

    const fill = await page
      .locator('ds-notification ds-icon svg *')
      .first()
      .evaluate(el => getComputedStyle(el).fill)
    const text = await page.locator('ds-notification h2').evaluate(el => getComputedStyle(el).color)
    expect(fill).toBe(text)
  })

  test('should render the light outline look for color outline-red', async ({ page }) => {
    await page.mount(`<ds-notification color="outline-red">Message</ds-notification>`)

    const bg = await page.locator('ds-notification #notification').evaluate(el => getComputedStyle(el).backgroundColor)
    const outline = await page.evaluate(() => {
      const d = document.createElement('div')
      d.style.background = 'var(--ds-notification-outline-red-color-background)'
      document.body.append(d)
      return getComputedStyle(d).backgroundColor
    })
    expect(bg).toBe(outline)
  })
})

test.describe('live region', () => {
  test('should have the live region on an inner element, not the host', async ({ page }) => {
    await page.mount(`<ds-notification>Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))

    await expect(dsNotification.el).not.toHaveAttribute('role')
    await expect(dsNotification.liveRegion).toHaveCount(1)
    expect(await dsNotification.el.getByRole('status').ariaSnapshot()).toMatch(/Message/)
  })

  test('should switch the region to alert/assertive with the alert prop', async ({ page }) => {
    await page.mount(`<ds-notification alert>Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))

    await expect(dsNotification.liveRegion).toHaveAttribute('role', 'alert')
    await expect(dsNotification.liveRegion).toHaveAttribute('aria-live', 'assertive')

    await dsNotification.el.evaluate((el: HTMLDsNotificationElement) => (el.alert = false))
    await expect(dsNotification.liveRegion).toHaveAttribute('role', 'status')
    await expect(dsNotification.liveRegion).toHaveAttribute('aria-live', 'polite')
  })

  test('should keep the close button out of the live region', async ({ page }) => {
    await page.mount(`<ds-notification closable heading="H" heading-level="h3">Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))
    const region = dsNotification.liveRegion

    await expect(region).toHaveCount(1)
    await expect(region.locator('ds-close')).toHaveCount(0)
    await expect(dsNotification.el.locator('ds-close')).toHaveCount(1)
    await expect(region.getByRole('heading', { level: 3, name: 'H' })).toBeVisible()
  })

  test('should contain heading and message in the same live region', async ({ page }) => {
    await page.mount(`<ds-notification heading="My Heading">The message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))

    await expect(dsNotification.liveRegion.locator('[part="heading"]')).toHaveText('My Heading')
    expect(await dsNotification.liveRegion.ariaSnapshot()).toMatch(/The message/)
  })

  test('should keep close out of an alert region', async ({ page }) => {
    await page.mount(`<ds-notification alert closable heading="H">Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))

    await expect(dsNotification.liveRegion).toHaveAttribute('role', 'alert')
    await expect(dsNotification.liveRegion.locator('ds-close')).toHaveCount(0)
    await expect(dsNotification.el.locator('ds-close')).toHaveCount(1)
  })

  test('should render a non-heading element for heading-level="p"', async ({ page }) => {
    await page.mount(`<ds-notification heading="H" heading-level="p">Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))

    expect(await dsNotification.heading.evaluate(el => el.tagName)).toBe('P')
    await expect(dsNotification.el.getByRole('heading')).toHaveCount(0)
  })

  test('should fall back to h2 for an invalid heading-level', async ({ page }) => {
    await page.mount(`<ds-notification heading="H" heading-level="div">Message</ds-notification>`)
    const dsNotification = new DsNotification(page.locator('ds-notification'))

    expect(await dsNotification.heading.evaluate(el => el.tagName)).toBe('H2')
  })

  for (const [attrs, position] of [
    ['no-icon', 'absolute'],
    ['', 'relative'],
  ]) {
    test(`should position a slotted brand icon ${position} for "${attrs}"`, async ({ page }) => {
      await page.mount(
        `<ds-notification ${attrs}><ds-brand-icon src="/assets/images/brand-icons/car-green.svg"></ds-brand-icon>Message</ds-notification>`,
      )

      await expect(page.locator('ds-brand-icon')).toHaveCSS('position', position)
    })
  }

  for (const size of ['', 'sm']) {
    test(`should center the status icon between accent bar and text for size "${size}"`, async ({ page }) => {
      await page.mount(`<ds-notification size="${size}">Message</ds-notification>`)
      const dsNotification = new DsNotification(page.locator('ds-notification'))

      const { left, right } = await dsNotification.section.evaluate(el => {
        const icon = getComputedStyle(el, '::before')
        const bar = parseFloat(getComputedStyle(el, '::after').width)
        const iconLeft = parseFloat(icon.left)
        return {
          left: iconLeft - bar,
          right: parseFloat(getComputedStyle(el).paddingLeft) - iconLeft - parseFloat(icon.width),
        }
      })

      expect(right).toBe(left)
    })
  }
})

const flag = surfaceFlag
const BUTTON = ['--_button-color-text', '--_button-color-background', '--_button-color-border']

test.describe('inverted surface', () => {
  test('should give slotted DS components their inverted look on the dark notification', async ({ page }) => {
    await page.mount(`
      <ds-notification><ds-button id="auto" color="secondary">A</ds-button></ds-notification>
      ${['info', 'success', 'warning', 'danger'].map(c => `<ds-notification color="${c}"><span class="dark">A</span></ds-notification>`).join('')}
      <ds-button id="ref" color="secondary" inverted>A</ds-button>
    `)

    await expect.poll(() => flag(page.locator('#auto'))).toBe('inverted')
    for (const el of await page.locator('.dark').all()) await expect.poll(() => flag(el)).toBe('inverted')
    await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), BUTTON)
  })

  for (const color of ['outline-default', 'outline-purple', 'outline-green', 'outline-yellow', 'outline-red']) {
    test(`should make the ${color} notification a colored surface`, async ({ page }) => {
      await page.mount(`<ds-notification color="${color}"><span id="c">A</span></ds-notification>`)

      await expect.poll(() => flag(page.locator('#c'))).toBe('colored')
    })
  }

  test('should set the flag on the .ds-notification class too', async ({ page }) => {
    await page.mount(`
      <div class="ds-notification"><span id="dark">A</span></div>
      <div class="ds-notification is-outline-default"><span id="outline">A</span></div>
    `)

    await expect.poll(() => flag(page.locator('#dark'))).toBe('inverted')
    await expect.poll(() => flag(page.locator('#outline'))).toBe('colored')
  })
})
