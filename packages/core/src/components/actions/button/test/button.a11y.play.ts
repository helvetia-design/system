import { DsButton, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-button>Button</ds-button>`)
  await a11y('ds-button')
})

test('icon only with a11yTitle', async ({ page, a11y }) => {
  await page.mount(`<ds-button icon="edit" square a-1-1y-title="Edit"></ds-button>`)
  await a11y('ds-button')
})

test.describe('colors', () => {
  const COLORS = [
    'primary',
    'secondary',
    'tertiary',
    'ghost',
    'brand-purple',
    'brand-red',
    'brand-yellow',
    'brand-green',
    'link',
    'light',
    'info',
    'success',
    'warning',
    'danger',
  ] as const
  COLORS.forEach(color => {
    test(color, async ({ page, a11y }) => {
      await page.mount(`<ds-button color="${color}">Button</ds-button>`)
      await a11y(`ds-button`)
    })
  })
})

test.describe('loading', () => {
  test('text button', async ({ page, a11y }) => {
    await page.mount(`<ds-button loading>Save</ds-button>`)

    await expect(page.getByRole('button')).toHaveAccessibleName('Save')
    await expect(page.locator('ds-button ds-spinner')).toHaveAttribute('aria-hidden', 'true')
    await a11y('ds-button')
  })

  test('icon only with a11yTitle', async ({ page, a11y }) => {
    await page.mount(`<ds-button icon="edit" square a-1-1y-title="Edit" loading></ds-button>`)

    await expect(page.getByRole('button')).toHaveAccessibleName('Edit')
    await a11y('ds-button')
  })
})

test.describe('live region', () => {
  test('exists and is empty while idle', async ({ page }) => {
    await page.mount(`<ds-button>Save</ds-button>`)
    const status = page.locator('ds-button .live-region')

    await expect(status).toHaveCount(1)
    await expect(status).toHaveText('')
    await expect(status).toHaveAttribute('aria-live', 'polite')
    await expect(page.locator('ds-button').getByRole('status')).toHaveCount(0)
  })

  test('gets the loading text when loading starts on a focused button, cleared when it ends', async ({ page }) => {
    await page.mount(`<ds-button>Save</ds-button>`)
    const host = page.locator('ds-button')
    const status = host.locator('.live-region')

    await page.keyboard.press('Tab')
    await expect(page.getByRole('button')).toBeFocused()

    await host.evaluate((el: HTMLDsButtonElement) => (el.loading = true))
    // "<name>, <loading text>"; default config language is de
    await expect(status).toHaveText('Save, Laden')
    await expect(page.getByRole('button')).toBeFocused()

    await host.evaluate((el: HTMLDsButtonElement) => (el.loading = false))
    await expect(status).toHaveText('')
  })

  test('icon only with a11yTitle prefixes the title', async ({ page }) => {
    await page.mount(`<ds-button icon="edit" square a-1-1y-title="Edit"></ds-button>`)
    const host = page.locator('ds-button')

    await host.evaluate((el: HTMLDsButtonElement) => (el.loading = true))
    await expect(host.locator('.live-region')).toHaveText('Edit, Laden')
  })
})

test.describe('keyboard', () => {
  test('focus stays on the button when loading starts', async ({ page }) => {
    await page.mount(`<ds-button>Save</ds-button>`)
    const button = page.getByRole('button', { name: 'Save' })

    await page.keyboard.press('Tab')
    await expect(button).toBeFocused()
    await page.locator('ds-button').evaluate((el: HTMLDsButtonElement) => (el.loading = true))

    await expect(button).toHaveAttribute('aria-busy', 'true')
    await expect(button).toBeFocused()
  })

  test('loading button is reachable with Tab', async ({ page }) => {
    await page.mount(`<ds-button loading>Save</ds-button>`)

    await page.keyboard.press('Tab')
    await expect(page.getByRole('button')).toBeFocused()
  })

  ;['Enter', 'Space'].forEach(key => {
    test(`${key} on a loading submit button activates nothing`, async ({ page }) => {
      await page.mount(`<form><ds-button element-type="submit" loading>Save</ds-button></form>`)
      const clickSpy = await new DsButton(page.locator('ds-button')).el.spyOnEvent('dsClick')
      const submitSpy = await page.locator('form').spyOnEvent('submit')

      await page.keyboard.press('Tab')
      await expect(page.getByRole('button')).toBeFocused()
      await page.keyboard.press(key)

      await expect(clickSpy).toHaveReceivedEventTimes(0)
      await expect(submitSpy).toHaveReceivedEventTimes(0)
    })
  })
})

test.describe('inline badge', () => {
  const BADGE = '<ds-badge size="sm" value="3" label="3 ungelesene Nachrichten"></ds-badge>'
  const CASES = [
    ['primary', ''],
    ['secondary', 'color="secondary"'],
    ['tertiary', 'color="tertiary"'],
    ['ghost', 'color="ghost"'],
    ['danger', 'color="danger"'],
    ['disabled', 'disabled'],
    ['loading', 'loading'],
  ] as const

  CASES.forEach(([name, attrs]) => {
    test(`axe: ${name}`, async ({ page, a11y }) => {
      await page.mount(`<ds-button ${attrs}>Nachrichten${BADGE}</ds-button>`)
      await a11y('ds-button')
    })
  })

  test('axe: danger badge', async ({ page, a11y }) => {
    await page.mount(
      `<ds-button>Nachrichten<ds-badge size="sm" color="danger" value="3" label="3 alerts"></ds-badge></ds-button>`,
    )
    await a11y('ds-button')
  })

  ;(['primary', 'secondary', 'ghost'] as const).forEach(color => {
    test(`axe: inverted ${color}`, async ({ page, a11y }) => {
      await page.mount(
        `<div class="s-bg-inverted"><ds-button inverted color="${color}">Nachrichten${BADGE}</ds-button></div>`,
      )
      await a11y('ds-button')
    })
  })

  test('name starts with the visible label, then the badge label (2.5.3)', async ({ page }) => {
    await page.mount(`<ds-button>Nachrichten${BADGE}</ds-button>`)
    await expect(page.getByRole('button')).toHaveAccessibleName('Nachrichten 3 ungelesene Nachrichten')
  })

  test('badge without label: visible number joins the name', async ({ page }) => {
    await page.mount(`<ds-button>Nachrichten<ds-badge size="sm" value="150"></ds-badge></ds-button>`)
    await expect(page.getByRole('button')).toHaveAccessibleName('Nachrichten 99+')
  })

  test('square button with a11yTitle and a badge is named by the title', async ({ page }) => {
    await page.mount(`<ds-button square icon="edit" a-1-1y-title="Notifications">${BADGE}</ds-button>`)
    await expect(page.getByRole('button')).toHaveAccessibleName('Notifications')
  })

  test('a11y-label replaces the name (badge excluded, documented)', async ({ page }) => {
    await page.mount(`<ds-button a-1-1y-label="Nachrichten, 3 neu">Nachrichten${BADGE}</ds-button>`)
    await expect(page.getByRole('button')).toHaveAccessibleName('Nachrichten, 3 neu')
  })

  test('badge adds no tab stop', async ({ page }) => {
    await page.mount(`<ds-button>Nachrichten${BADGE}</ds-button><button>after</button>`)
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: /^Nachrichten/ })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
  })

  test('host target size unchanged at size sm', async ({ page }) => {
    await page.mount(`<ds-button size="sm">Nachrichten${BADGE}</ds-button>`)
    await expectMinTargetSize(page.getByRole('button'))
  })
})
