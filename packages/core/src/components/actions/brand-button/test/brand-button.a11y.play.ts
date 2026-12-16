import { DsBrandButton, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

// inline SVG: a `src` fetch blocks hydration and times out under parallel workers
const ICON = "<svg viewBox='0 0 24 24'><circle cx='12' cy='12' r='10'/></svg>"
const SIZES = ['', 'lg'] as const
const COLORS = ['purple', 'red', 'yellow', 'green'] as const

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-brand-button icon="${ICON}">Label</ds-brand-button>`)
  await expect(page.getByRole('button')).toHaveAccessibleName('Label')
  await expect(page.locator('ds-brand-button ds-brand-icon')).toHaveAttribute('aria-hidden', 'true')
  await a11y('ds-brand-button')
})

test.describe('colors x sizes', () => {
  COLORS.forEach(color => {
    SIZES.forEach(size => {
      const sizeAttr = size ? ` size="${size}"` : ''
      test(`${color} ${size || 'base'}`, async ({ page, a11y }) => {
        await page.mount(`<ds-brand-button icon="${ICON}" color="${color}"${sizeAttr}>Label</ds-brand-button>`)
        await a11y('ds-brand-button')
      })
    })
  })
})

test.describe('states', () => {
  SIZES.forEach(size => {
    const sizeAttr = size ? ` size="${size}"` : ''

    test(`disabled ${size || 'base'}`, async ({ page, a11y }) => {
      await page.mount(`<ds-brand-button icon="${ICON}"${sizeAttr} disabled>Label</ds-brand-button>`)
      const button = page.getByRole('button', { name: 'Label' })

      await expect(button).toHaveAttribute('disabled')
      await expect(button).toHaveAttribute('aria-disabled', 'true')
      await expect(button).toHaveAttribute('aria-busy', 'false')
      await expect(page.locator('ds-brand-button ds-brand-icon')).toHaveAttribute('aria-hidden', 'true')
      await a11y('ds-brand-button')
    })

    test(`loading ${size || 'base'}`, async ({ page, a11y }) => {
      await page.mount(`<ds-brand-button icon="${ICON}"${sizeAttr} loading>Label</ds-brand-button>`)
      const button = page.getByRole('button')

      // exact name proves the spinner's "Loading" label does not leak into it
      await expect(button).toHaveAccessibleName('Label')
      // toBeDisabled() also passes on aria-disabled, so assert the native attribute directly
      await expect(button).not.toHaveAttribute('disabled')
      await expect(button).toHaveAttribute('aria-disabled', 'true')
      await expect(button).toHaveAttribute('aria-busy', 'true')
      await expect(page.locator('ds-brand-button ds-spinner')).toHaveAttribute('aria-hidden', 'true')
      await expect(page.locator('ds-brand-button ds-brand-icon')).toBeHidden()
      await expect(page.locator('ds-brand-button ds-brand-icon')).toHaveAttribute('aria-hidden', 'true')
      await a11y('ds-brand-button')
    })
  })

  test('a11yLabel overrides the name', async ({ page, a11y }) => {
    await page.mount(`<ds-brand-button icon="${ICON}" a-1-1y-label="Open claims">Claims</ds-brand-button>`)
    await expect(page.getByRole('button')).toHaveAccessibleName('Open claims')
    await a11y('ds-brand-button')
  })

  test('link', async ({ page, a11y }) => {
    await page.mount(`<ds-brand-button icon="${ICON}" href="#target">Label</ds-brand-button>`)
    const link = page.getByRole('link', { name: 'Label' })

    await expect(link).toHaveAttribute('href', '#target')
    // M3: type/disabled are invalid on anchors
    await expect(link).not.toHaveAttribute('type')
    await expect(link).not.toHaveAttribute('disabled')
    await a11y('ds-brand-button')
  })

  test('disabled link', async ({ page, a11y }) => {
    await page.mount(`<ds-brand-button icon="${ICON}" href="#target" disabled>Label</ds-brand-button>`)
    const link = page.getByRole('link', { name: 'Label' })

    await expect(link).toHaveAttribute('aria-disabled', 'true')
    await expect(link).not.toHaveAttribute('disabled')
    await a11y('ds-brand-button')
  })

  test('aria state props reach the native element', async ({ page, a11y }) => {
    await page.mount(
      `<ds-brand-button icon="${ICON}" a-1-1y-controls="panel" a-1-1y-haspopup="menu">Menu</ds-brand-button><div id="panel"></div>`,
    )
    const button = page.getByRole('button', { name: 'Menu' })

    await expect(button).toHaveAttribute('aria-controls', 'panel')
    await expect(button).toHaveAttribute('aria-haspopup', 'menu')
    await a11y('ds-brand-button')
  })
})

test.describe('target size (2.5.8)', () => {
  SIZES.forEach(size => {
    const sizeAttr = size ? ` size="${size}"` : ''
    ;['', 'loading'].forEach(state => {
      test(`${size || 'base'} ${state || 'idle'}`, async ({ page }) => {
        await page.mount(`<ds-brand-button icon="${ICON}"${sizeAttr} ${state}>Label</ds-brand-button>`)
        await expectMinTargetSize(page.getByRole('button'))
      })
    })
  })
})

test.describe('live region', () => {
  test('exists and is empty while idle', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}">Save</ds-brand-button>`)
    const status = page.locator('ds-brand-button').getByRole('status')

    await expect(status).toHaveCount(1)
    await expect(status).toHaveText('')
  })

  test('announces "<name>, <loading text>" on focused button, cleared when it ends', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}">Save</ds-brand-button>`)
    const host = page.locator('ds-brand-button')
    const status = host.getByRole('status')

    await page.keyboard.press('Tab')
    await expect(page.getByRole('button')).toBeFocused()

    await host.evaluate((el: HTMLDsBrandButtonElement) => (el.loading = true))
    // default config language is de
    await expect(status).toHaveText('Save, Laden')
    await expect(page.getByRole('button')).toBeFocused()

    await host.evaluate((el: HTMLDsBrandButtonElement) => (el.loading = false))
    await expect(status).toHaveText('')
  })

  test('a11yLabel is used as the announced name', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}" a-1-1y-label="Open claims">Claims</ds-brand-button>`)
    const host = page.locator('ds-brand-button')

    await host.evaluate((el: HTMLDsBrandButtonElement) => (el.loading = true))
    await expect(host.getByRole('status')).toHaveText('Open claims, Laden')
  })
})

test.describe('keyboard', () => {
  test('Tab reaches the native button, host is not a tab stop', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}">Save</ds-brand-button><button>after</button>`)
    const button = page.getByRole('button', { name: 'Save' })

    await page.keyboard.press('Tab')
    await expect(button).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(button).toBeFocused()
  })

  test('Tab skips a disabled button', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}" disabled>Save</ds-brand-button><button>after</button>`)

    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
  })

  test('Tab reaches a disabled link, activation is blocked', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}" href="#x" disabled>Go</ds-brand-button>`)
    const spy = await new DsBrandButton(page.locator('ds-brand-button')).el.spyOnEvent('dsClick')

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link')).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(spy).toHaveReceivedEventTimes(0)
    expect(page.url()).not.toContain('#x')
  })

  test('loading button is reachable with Tab', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}" loading>Save</ds-brand-button>`)

    await page.keyboard.press('Tab')
    await expect(page.getByRole('button')).toBeFocused()
  })

  test('focus stays on the button when loading toggles on and off', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}">Save</ds-brand-button>`)
    const host = page.locator('ds-brand-button')
    const button = page.getByRole('button', { name: 'Save' })

    await page.keyboard.press('Tab')
    await expect(button).toBeFocused()

    await host.evaluate((el: HTMLDsBrandButtonElement) => (el.loading = true))
    await expect(button).toHaveAttribute('aria-busy', 'true')
    await expect(button).toBeFocused()

    await host.evaluate((el: HTMLDsBrandButtonElement) => (el.loading = false))
    await expect(button).toHaveAttribute('aria-busy', 'false')
    await expect(button).toBeFocused()
  })

  ;['Enter', 'Space'].forEach(key => {
    test(`${key} on an enabled button emits dsClick and keeps focus`, async ({ page }) => {
      await page.mount(`<ds-brand-button icon="${ICON}">Save</ds-brand-button>`)
      const spy = await new DsBrandButton(page.locator('ds-brand-button')).el.spyOnEvent('dsClick')

      await page.keyboard.press('Tab')
      await page.keyboard.press(key)

      await expect(spy).toHaveReceivedEventTimes(1)
      await expect(page.getByRole('button')).toBeFocused()
    })

    test(`${key} on an enabled submit button submits the form`, async ({ page }) => {
      await page.mount(`<form><ds-brand-button icon="${ICON}" element-type="submit">Save</ds-brand-button></form>`)
      const submitSpy = await page.locator('form').spyOnEvent('submit')

      await page.keyboard.press('Tab')
      await page.keyboard.press(key)

      await expect(submitSpy).toHaveReceivedEventTimes(1)
    })

    test(`${key} on a loading submit button activates nothing`, async ({ page }) => {
      await page.mount(
        `<form><ds-brand-button icon="${ICON}" element-type="submit" loading>Save</ds-brand-button></form>`,
      )
      const clickSpy = await new DsBrandButton(page.locator('ds-brand-button')).el.spyOnEvent('dsClick')
      const submitSpy = await page.locator('form').spyOnEvent('submit')

      await page.keyboard.press('Tab')
      await expect(page.getByRole('button')).toBeFocused()
      await page.keyboard.press(key)

      await expect(clickSpy).toHaveReceivedEventTimes(0)
      await expect(submitSpy).toHaveReceivedEventTimes(0)
    })
  })

  test('Enter on an enabled link emits dsClick and dsNavigate', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}" href="#x">Go</ds-brand-button>`)
    const el = new DsBrandButton(page.locator('ds-brand-button')).el
    const clickSpy = await el.spyOnEvent('dsClick')
    const navSpy = await el.spyOnEvent('dsNavigate')

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link')).toBeFocused()
    await page.keyboard.press('Enter')

    await expect(clickSpy).toHaveReceivedEventTimes(1)
    await expect(navSpy).toHaveReceivedEventTimes(1)
  })

  test('Space on a link does nothing', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="${ICON}" href="#x">Go</ds-brand-button>`)
    const spy = await new DsBrandButton(page.locator('ds-brand-button')).el.spyOnEvent('dsClick')

    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')

    await expect(spy).toHaveReceivedEventTimes(0)
    await expect(page.getByRole('link')).toBeFocused()
  })
})
