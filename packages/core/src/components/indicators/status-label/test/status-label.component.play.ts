import { DsStatusLabel, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  // seam 5
  test('renders the slot text with defaults', async ({ page }) => {
    await page.mount(`<ds-status-label>Open</ds-status-label>`)
    const status = new DsStatusLabel(page.locator('ds-status-label'))

    await status.assertToBeVisible()
    await status.assertToContainText('Open')
    await expect(status.el).not.toHaveAttribute('role', /.*/)
  })

  // seam 6
  test('icon-only with a label exposes the label as text', async ({ page }) => {
    await page.mount(`<ds-status-label icon="check" label="Paid"></ds-status-label>`)
    const status = new DsStatusLabel(page.locator('ds-status-label'))

    await status.assertScreenReaderText('Paid')
    await expect(status.icon).toHaveAttribute('aria-hidden', 'true')
  })

  test('warns for an icon-only status without a label', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))

    await page.mount(`<ds-status-label icon="check"></ds-status-label>`)
    await new DsStatusLabel(page.locator('ds-status-label')).assertToBeVisible()

    expect(warnings.some(w => w.includes('[ds-status-label]'))).toBe(true)
  })

  // seam 7
  test('renders one corner badge top-right', async ({ page }) => {
    await page.mount(
      `<ds-status-label>Pending<ds-badge slot="badge" size="sm" icon="info-circle" color="warning"></ds-badge></ds-status-label>`,
    )
    const status = new DsStatusLabel(page.locator('ds-status-label'))

    await status.assertBadgeTopRight()
  })

  test('warns when more than one badge is slotted', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))

    await page.mount(
      `<ds-status-label>Pending<ds-badge slot="badge" icon="bell"></ds-badge><ds-badge slot="badge" icon="bell"></ds-badge></ds-status-label>`,
    )
    await new DsStatusLabel(page.locator('ds-status-label')).assertToBeVisible()

    await expect.poll(() => warnings.some(w => w.includes('[ds-status-label]'))).toBe(true)
  })

  test('a native button around the badge has no button chrome and a 24px hit area', async ({ page }) => {
    await page.mount(
      `<ds-status-label color="success">Interactive<button type="button" slot="badge" aria-label="More info"><ds-badge size="sm" icon="info-circle" color="info"></ds-badge></button></ds-status-label>`,
    )
    const status = new DsStatusLabel(page.locator('ds-status-label'))

    await status.assertBadgeButtonUnstyled()
    await status.assertBadgeButtonTopRight()
  })

  test('xs badge in a button keeps a 24px hit area', async ({ page }) => {
    await page.mount(
      `<ds-status-label size="sm" color="danger">Overdue<button type="button" slot="badge" aria-label="Reminder"><ds-badge size="xs" icon="bell" color="danger"></ds-badge></button></ds-status-label>`,
    )

    await new DsStatusLabel(page.locator('ds-status-label')).assertBadgeButtonUnstyled()
  })

  test('warns for a dot badge in the badge slot, but still renders it', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))

    await page.mount(
      `<ds-status-label>Pending<ds-badge slot="badge" size="sm" label="New"></ds-badge></ds-status-label>`,
    )
    const status = new DsStatusLabel(page.locator('ds-status-label'))

    await expect(status.badge).toBeVisible()
    await expect.poll(() => warnings.some(w => w.includes('[ds-status-label]') && /dot/i.test(w))).toBe(true)
  })

  test('no dot warning for a badge with an icon or inside a button', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))

    await page.mount(
      `<ds-status-label>Pending<button type="button" slot="badge" aria-label="Info"><ds-badge size="sm" icon="info-circle"></ds-badge></button></ds-status-label>`,
    )
    await new DsStatusLabel(page.locator('ds-status-label')).assertToBeVisible()
    await page.waitForTimeout(500)

    expect(warnings.some(w => w.includes('[ds-status-label]') && /dot/i.test(w))).toBe(false)
  })

  // seam 13
  test('truncated: label is focusable and shows the full text in a tooltip; wide: neither', async ({ page }) => {
    await page.mount(
      `<div id="box" style="width: 80px"><ds-status-label>Kfz-Haftpflichtversicherungsbeitragsrueckerstattung</ds-status-label></div>`,
    )
    const status = new DsStatusLabel(page.locator('ds-status-label'))

    await status.assertTruncated()
    await status.focusLabel()
    await status.assertTooltipText('Kfz-Haftpflichtversicherungsbeitragsrueckerstattung')

    await page.locator('#box').evaluate(el => ((el as HTMLElement).style.width = '800px'))
    await page.locator('body').click()
    await status.assertNotTruncated()
  })
})

test.describe('touch', () => {
  // seam 14
  test('tap on a truncated label opens the tooltip', { tag: '@touch' }, async ({ page }) => {
    await page.mount(
      `<div style="width: 80px"><ds-status-label>Kfz-Haftpflichtversicherungsbeitragsrueckerstattung</ds-status-label></div>`,
    )
    const status = new DsStatusLabel(page.locator('ds-status-label'))

    await status.label.tap()
    await status.assertTooltipText('Kfz-Haftpflichtversicherungsbeitragsrueckerstattung')
  })
})

test.describe('icon-only', () => {
  for (const [size, height] of [
    ['xs', 20],
    ['sm', 24],
    ['base', 32],
  ] as const) {
    test(`is a circle at size ${size}`, async ({ page }) => {
      await page.mount(`<ds-status-label size="${size}" color="success" icon="check" label="Paid"></ds-status-label>`)

      await new DsStatusLabel(page.locator('ds-status-label')).assertIsCircle(height)
    })
  }
})

test.describe('glyph clipping', () => {
  test('the text is not clipped vertically', async ({ page }) => {
    await page.mount(`<ds-status-label color="grey">grey gypsy info</ds-status-label>`)

    await new DsStatusLabel(page.locator('ds-status-label')).assertNotClippedVertically()
  })
})

test.describe('visual fixture', () => {
  test('renders without page errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', err => errors.push(err.message))

    await page.goto('/components/indicators/status-label/test/status-label.visual.html')
    await page.waitForFunction(() => document.querySelector('ds-status-label.hydrated'))

    expect(errors).toEqual([])
  })
})

test.describe('repair', () => {
  // CR5
  test('renders the label text only for an icon-only status', async ({ page }) => {
    await page.mount(`<ds-status-label color="success" icon="check" label="Paid">Visible text</ds-status-label>`)

    await expect(page.locator('ds-status-label .sr-only')).toHaveCount(0)
  })

  // A2
  test('the tooltip text follows a change of the slot text', async ({ page }) => {
    await page.mount(
      `<div style="width: 80px"><ds-status-label id="s">Kfz-Haftpflichtversicherungsbeitragsrueckerstattung</ds-status-label></div>`,
    )
    const status = new DsStatusLabel(page.locator('ds-status-label'))
    await status.assertTruncated()

    await page.locator('#s').evaluate(el => (el.textContent = 'Eine andere sehr lange Beschriftung ohne Platz'))

    await status.assertTooltipText('Eine andere sehr lange Beschriftung ohne Platz')
  })

  test('an icon-only status turns into a pill once text is slotted', async ({ page }) => {
    await page.mount(`<ds-status-label id="s" icon="check" label="Paid"></ds-status-label>`)
    const status = new DsStatusLabel(page.locator('ds-status-label'))
    await status.assertIsCircle(32)

    await page.locator('#s').evaluate(el => (el.textContent = 'Paid in full'))

    await expect(status.el).not.toHaveClass(/is-icon-only/)
  })

  // P8
  test('warns for a status label without text and icon', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))

    await page.mount(`<ds-status-label color="info"></ds-status-label>`)
    await new DsStatusLabel(page.locator('ds-status-label')).assertToBeVisible()

    await expect.poll(() => warnings.some(w => w.includes('[ds-status-label]') && /empty/i.test(w))).toBe(true)
  })

  // P2
  test('the interactive corner badge button sets touch-action: manipulation', async ({ page }) => {
    await page.mount(
      `<ds-status-label>Pending<button type="button" slot="badge" aria-label="Info"><ds-badge size="sm" icon="info-circle"></ds-badge></button></ds-status-label>`,
    )

    await expect(new DsStatusLabel(page.locator('ds-status-label')).badgeButton).toHaveCSS(
      'touch-action',
      'manipulation',
    )
  })

  // A1
  test('a dark status label focuses with the inverted ring color', async ({ page }) => {
    await page.mount(
      `<div style="width: 80px"><ds-status-label id="light" color="grey">Kfz-Haftpflichtversicherungsbeitragsrueckerstattung</ds-status-label><ds-status-label id="dark" color="purple-dark">Kfz-Haftpflichtversicherungsbeitragsrueckerstattung</ds-status-label></div>`,
    )
    const ring = async (id: string) => {
      const label = page.locator(`#${id} #label`)
      await label.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      return label.evaluate(el => getComputedStyle(el).outlineColor)
    }

    expect(await ring('dark')).not.toBe(await ring('light'))
  })

  // A-1
  test('a yellow-dark status label focuses with the default ring color', async ({ page }) => {
    await page.mount(
      `<div style="width: 80px"><ds-status-label id="light" color="grey">Kfz-Haftpflichtversicherungsbeitragsrueckerstattung</ds-status-label><ds-status-label id="y" color="yellow-dark">Kfz-Haftpflichtversicherungsbeitragsrueckerstattung</ds-status-label></div>`,
    )
    const ring = async (id: string) => {
      const label = page.locator(`#${id} #label`)
      await label.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      return label.evaluate(el => getComputedStyle(el).outlineColor)
    }

    expect(await ring('y')).toBe(await ring('light'))
  })
})
