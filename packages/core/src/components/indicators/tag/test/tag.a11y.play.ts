import { DsTag, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

const COLORS = [
  'grey',
  'primary',
  'white',
  'purple-light',
  'red-light',
  'yellow-light',
  'green-light',
  'purple-dark',
  'red-dark',
  'yellow-dark',
  'green-dark',
] as const
const SIZES = ['sm', 'base', 'lg'] as const

test.describe('axe', () => {
  test('basic', async ({ page, a11y }) => {
    await page.mount('<ds-tag>Auto</ds-tag>')
    await a11y('ds-tag')
  })

  SIZES.forEach(size => {
    test.describe(`size ${size}`, () => {
      COLORS.forEach(color => {
        test(color, async ({ page, a11y }) => {
          await page.mount(`<ds-tag size="${size}" color="${color}">Auto</ds-tag>`)
          await a11y('ds-tag')
        })
      })
    })
  })

  test('icon', async ({ page, a11y }) => {
    await page.mount('<ds-tag icon="check">Auto</ds-tag>')
    await a11y('ds-tag')
  })

  test('disabled', async ({ page, a11y }) => {
    await page.mount('<ds-tag disabled>Auto</ds-tag>')
    await a11y('ds-tag')
  })

  test.describe('count', () => {
    ;(['grey', 'primary', 'white', 'purple-light', 'green-dark', 'yellow-dark'] as const).forEach(color => {
      test(color, async ({ page, a11y }) => {
        await page.mount(`<ds-tag color="${color}" count="12">Auto</ds-tag>`)
        await a11y('ds-tag')
      })
    })
  })

  test('closable', async ({ page, a11y }) => {
    await page.mount('<ds-tag closable>Auto</ds-tag>')
    await a11y('ds-tag')
  })

  test.describe('closable colors', () => {
    COLORS.forEach(color => {
      test(color, async ({ page, a11y }) => {
        await page.mount(`<ds-tag closable color="${color}">Auto</ds-tag>`)
        await a11y('ds-tag')
      })
    })
  })

  test('selectable unselected', async ({ page, a11y }) => {
    await page.mount('<ds-tag selectable>Auto</ds-tag>')
    await a11y('ds-tag')
  })

  test('selectable selected', async ({ page, a11y }) => {
    await page.mount('<ds-tag selectable selected>Auto</ds-tag>')
    await a11y('ds-tag')
  })

  test('selectable disabled', async ({ page, a11y }) => {
    await page.mount('<ds-tag selectable disabled>Auto</ds-tag>')
    await a11y('ds-tag')
  })

  test('selectable sm selected', async ({ page, a11y }) => {
    await page.mount('<ds-tag selectable selected size="sm">Auto</ds-tag>')
    await a11y('ds-tag')
  })

  test('inverted surface: white', async ({ page, a11y }) => {
    await page.mount('<div class="s-bg-inverted"><ds-tag color="white" count="3">Auto</ds-tag></div>')
    await a11y('ds-tag')
  })

  test('truncated', async ({ page, a11y }) => {
    await page.mount('<div style="width: 80px"><ds-tag>Kfz-Haftpflichtversicherung</ds-tag></div>')
    await expect(new DsTag(page.locator('ds-tag')).label).toHaveAttribute('tabindex', '0')
    await a11y('ds-tag')
  })

  test('forced colors: selected + count', async ({ page, a11y }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount('<ds-tag selectable selected>Auto</ds-tag> <ds-tag count="12">Auto</ds-tag>')
    await a11y('ds-tag')
  })
})

test.describe('semantics', () => {
  test('plain tag: no role, not focusable, icon hidden', async ({ page }) => {
    await page.mount('<button>before</button><ds-tag icon="check">Auto</ds-tag><button>after</button>')
    const tag = page.locator('ds-tag')

    await expect(tag).not.toHaveAttribute('role', /.*/)
    await expect(tag.locator('[part="icon"]')).toHaveAttribute('aria-hidden', 'true')
    await page.getByRole('button', { name: 'before' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
  })

  test('count reads after the text, separated by a space (T-9)', async ({ page }) => {
    await page.mount('<ds-tag count="12">Auto</ds-tag>')

    await expect(page.locator('ds-tag')).toMatchAriaSnapshot('- text: Auto 12')
  })
})

test.describe('keyboard: selectable', () => {
  test('Space and Enter toggle aria-pressed and emit dsChange; focus stays', async ({ page }) => {
    await page.mount('<ds-tag selectable>Auto</ds-tag>')
    const spy = await page.locator('ds-tag').spyOnEvent('dsChange')
    const button = page.getByRole('button', { name: 'Auto' })

    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Tab')
    await expect(button).toBeFocused()

    await page.keyboard.press('Space')
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(button).toBeFocused()
    await expect(spy).toHaveReceivedEventDetail(true)

    await page.keyboard.press('Enter')
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    await expect(button).toBeFocused()
    await expect(spy).toHaveReceivedEventDetail(false)
    await expect(spy).toHaveReceivedEventTimes(2)
  })

  test('selected check icon is hidden; state lives on aria-pressed', async ({ page }) => {
    await page.mount('<ds-tag selectable selected>Auto</ds-tag>')

    await expect(page.getByRole('button', { name: 'Auto', pressed: true })).toBeVisible()
    await expect(page.locator('ds-tag [part="check"]')).toHaveAttribute('aria-hidden', 'true')
  })

  test('disabled is skipped by Tab', async ({ page }) => {
    await page.mount('<button>before</button><ds-tag selectable disabled>Auto</ds-tag><button>after</button>')

    await page.getByRole('button', { name: 'before' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
  })

  test('focus ring is an outline on the selected primary button', async ({ page }) => {
    await page.mount('<ds-tag selectable selected>Auto</ds-tag>')
    await page.keyboard.press('Tab')
    const button = page.getByRole('button', { name: 'Auto' })

    await expect(button).toBeFocused()
    await expect(button).not.toHaveCSS('outline-style', 'none')
    await expect(button).not.toHaveCSS('outline-width', '0px')
  })

  SIZES.filter(s => s !== 'lg').forEach(size => {
    test(`target size ≥ 24 on ${size}`, async ({ page }) => {
      await page.mount(`<ds-tag selectable size="${size}">A</ds-tag>`)
      await expectMinTargetSize(page.getByRole('button', { name: 'A' }))
    })
  })
})

// Default language is de: "<text> entfernen" (T-4).
test.describe('keyboard: closable', () => {
  test('Tab reaches the ✕ named "<text> entfernen"; Enter and Space emit dsCloseClick', async ({ page }) => {
    await page.mount('<ds-tag closable>Auto</ds-tag>')
    const spy = await page.locator('ds-tag').spyOnEvent('dsCloseClick')
    const close = page.getByRole('button', { name: 'Auto entfernen' })

    await page.keyboard.press('Tab')
    await expect(close).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await expect(spy).toHaveReceivedEventTimes(2)
  })

  test('remove names are unique in a group (2.4.6)', async ({ page }) => {
    await page.mount('<ds-tag closable>Auto</ds-tag><ds-tag closable>Haus</ds-tag>')

    await expect(page.getByRole('button', { name: 'Auto entfernen' })).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Haus entfernen' })).toHaveCount(1)
  })

  test('✕ target size ≥ 24', async ({ page }) => {
    await page.mount('<ds-tag closable>A</ds-tag>')
    await expectMinTargetSize(page.getByRole('button', { name: 'A entfernen' }))
  })

  test('disabled renders no ✕', async ({ page }) => {
    await page.mount('<ds-tag closable disabled>Auto</ds-tag>')
    await expect(page.getByRole('button')).toHaveCount(0)
  })
})

test.describe('keyboard: truncated', () => {
  const LONG = 'Kfz-Haftpflichtversicherungsbeitragsrückerstattung'

  test('Tab focuses the pill and shows the full text; Esc hides it', async ({ page }) => {
    await page.mount(`<div style="width: 120px"><ds-tag>${LONG}</ds-tag></div>`)
    const tag = new DsTag(page.locator('ds-tag'))
    await tag.assertTruncated()
    await expect(tag.tooltip).toHaveClass(/hydrated/)

    await page.keyboard.press('Tab')
    await expect(tag.label).toBeFocused()
    await expect(tag.label).not.toHaveCSS('outline-style', 'none')
    // The tooltip host is 0×0; its container is what shows.
    await expect(tag.tooltip).toHaveAttribute('aria-hidden', 'false')
    await expect(tag.tooltip.locator('[part="container"]')).toBeVisible()
    await expect(tag.tooltip).toHaveText(LONG)

    await page.keyboard.press('Escape')
    await expect(tag.tooltip).toHaveAttribute('aria-hidden', 'true')
    await expect(tag.tooltip.locator('[part="container"]')).toBeHidden()
    await expect(tag.label).toBeFocused()
  })

  test('not truncated: no tab stop, no tooltip', async ({ page }) => {
    await page.mount('<button>before</button><ds-tag>Auto</ds-tag><button>after</button>')

    await page.getByRole('button', { name: 'before' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
    await expect(page.locator('ds-tag ds-tooltip')).toHaveCount(0)
  })

  test('truncated selectable: one tab stop, name is the full text', async ({ page }) => {
    await page.mount(`<div style="width: 120px"><ds-tag selectable>${LONG}</ds-tag></div><button>after</button>`)

    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: LONG })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
  })
})
