import { DsStatusLabel, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

const COLORS = [
  'grey',
  'info',
  'success',
  'warning',
  'danger',
  'primary-dark',
  'purple-light',
  'purple-dark',
  'red-light',
  'red-dark',
  'yellow-light',
  'yellow-dark',
  'green-light',
  'green-dark',
] as const
const SIZES = ['xs', 'sm', 'base'] as const

test.describe('axe', () => {
  test('basic', async ({ page, a11y }) => {
    await page.mount(`<ds-status-label>Open</ds-status-label>`)
    await a11y('ds-status-label')
  })

  SIZES.forEach(size => {
    test.describe(`size ${size}`, () => {
      COLORS.forEach(color => {
        test(color, async ({ page, a11y }) => {
          await page.mount(`<ds-status-label size="${size}" color="${color}" icon="check">Open</ds-status-label>`)
          await a11y('ds-status-label')
        })
      })
    })
  })

  test('icon-only with label', async ({ page, a11y }) => {
    await page.mount(`<ds-status-label icon="check" color="success" label="Paid"></ds-status-label>`)
    await a11y('ds-status-label')
  })

  test('corner badge', async ({ page, a11y }) => {
    await page.mount(
      `<ds-status-label>Pending<ds-badge slot="badge" size="sm" icon="info-circle" color="warning" label="Needs review"></ds-badge></ds-status-label>`,
    )
    await a11y('ds-status-label')
  })

  test('interactive corner badge', async ({ page, a11y }) => {
    await page.mount(
      `<ds-status-label>Pending<button type="button" slot="badge" aria-label="More info about Pending"><ds-badge size="sm" icon="info-circle" color="info"></ds-badge></button></ds-status-label>`,
    )
    await a11y('ds-status-label')
  })

  test('truncated', async ({ page, a11y }) => {
    await page.mount(`<div style="width: 100px"><ds-status-label>Kfz-Haftpflichtversicherung</ds-status-label></div>`)
    await new DsStatusLabel(page.locator('ds-status-label')).assertTruncated()
    await a11y('ds-status-label')
  })

  test('forced colors', async ({ page, a11y }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<ds-status-label color="success" icon="check">Paid</ds-status-label>`)
    await a11y('ds-status-label')
  })
})

test.describe('semantics', () => {
  test('no role, no live region, not focusable, icon hidden', async ({ page }) => {
    await page.mount(
      `<button>before</button><ds-status-label icon="check">Paid</ds-status-label><button>after</button>`,
    )
    const status = new DsStatusLabel(page.locator('ds-status-label'))

    await expect(status.el).not.toHaveAttribute('role', /.*/)
    await expect(status.el).not.toHaveAttribute('aria-live', /.*/)
    await expect(status.el.locator('[aria-live], [role="status"], [role="alert"]')).toHaveCount(0)
    await expect(status.icon).toHaveAttribute('aria-hidden', 'true')
    await page.getByRole('button', { name: 'before' }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
  })

  test('icon-only: AT reads the label only', async ({ page }) => {
    await page.mount(`<ds-status-label icon="check" label="Paid"></ds-status-label>`)

    await expect(page.locator('ds-status-label')).toMatchAriaSnapshot('- text: Paid')
  })

  test('corner badge is read after the status text (1.3.2)', async ({ page }) => {
    await page.mount(
      `<ds-status-label>Pending<ds-badge slot="badge" size="sm" icon="info-circle" label="Needs review"></ds-badge></ds-status-label>`,
    )

    await expect(page.locator('ds-status-label')).toMatchAriaSnapshot('- text: Pending Needs review')
  })
})

test.describe('keyboard: interactive corner badge', () => {
  // Status size → its corner badge size (sm badge on base, xs badge on sm).
  ;(
    [
      ['sm', 'xs'],
      ['base', 'sm'],
    ] as const
  ).forEach(([size, badgeSize]) => {
    test(`size ${size}: the button is the only tab stop, named, ≥ 24×24`, async ({ page }) => {
      await page.mount(
        `<button>before</button><ds-status-label size="${size}" color="danger">Overdue<button type="button" slot="badge" aria-label="Reminder for Overdue"><ds-badge size="${badgeSize}" icon="bell" color="danger"></ds-badge></button></ds-status-label><button>after</button>`,
      )
      const corner = page.getByRole('button', { name: 'Reminder for Overdue' })

      await page.getByRole('button', { name: 'before' }).focus()
      await page.keyboard.press('Tab')
      await expect(corner).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', { name: 'after' })).toBeFocused()
      await expectMinTargetSize(corner)
    })
  })

  test('focus ring visible on the corner button', async ({ page }) => {
    await page.mount(
      `<ds-status-label>Pending<button type="button" slot="badge" aria-label="Info"><ds-badge size="sm" icon="info-circle"></ds-badge></button></ds-status-label>`,
    )
    await page.keyboard.press('Tab')
    const corner = page.getByRole('button', { name: 'Info' })

    await expect(corner).toBeFocused()
    await expect(corner).not.toHaveCSS('box-shadow', 'none')
  })
})

test.describe('keyboard: truncated', () => {
  const LONG = 'Kfz-Haftpflichtversicherungsbeitragsrückerstattung'

  test('Tab focuses the pill and shows the full text; Esc hides it', async ({ page }) => {
    await page.mount(`<div style="width: 120px"><ds-status-label>${LONG}</ds-status-label></div>`)
    const status = new DsStatusLabel(page.locator('ds-status-label'))
    await status.assertTruncated()
    await expect(status.tooltip).toHaveClass(/hydrated/)

    await page.keyboard.press('Tab')
    await expect(status.label).toBeFocused()
    await expect(status.label).not.toHaveCSS('outline-style', 'none')
    // The tooltip host is 0×0; its container is what shows.
    await expect(status.tooltip).toHaveAttribute('aria-hidden', 'false')
    await expect(status.tooltip.locator('[part="container"]')).toBeVisible()
    await expect(status.tooltip).toHaveText(LONG)

    await page.keyboard.press('Escape')
    await expect(status.tooltip).toHaveAttribute('aria-hidden', 'true')
    await expect(status.label).toBeFocused()
  })

  test('truncated + interactive badge: two tab stops, pill then badge', async ({ page }) => {
    await page.mount(
      `<div style="width: 120px"><ds-status-label>${LONG}<button type="button" slot="badge" aria-label="Info"><ds-badge size="sm" icon="info-circle"></ds-badge></button></ds-status-label></div>`,
    )
    const status = new DsStatusLabel(page.locator('ds-status-label'))
    await status.assertTruncated()

    await page.keyboard.press('Tab')
    await expect(status.label).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Info' })).toBeFocused()
  })
})
