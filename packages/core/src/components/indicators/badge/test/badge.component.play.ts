import { DsBadge, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  // seam 1
  test('renders a dot by default (no value, no icon)', async ({ page }) => {
    await page.mount(`<ds-badge></ds-badge>`)
    const dsBadge = new DsBadge(page.locator('ds-badge'))

    await dsBadge.assertToBeVisible()
    await dsBadge.assertToBeDot()
  })

  test('should reflect color and size as host classes', async ({ page }) => {
    await page.mount(`<ds-badge color="green" size="sm">42</ds-badge>`)

    const badge = page.locator('ds-badge')

    await expect(badge).toHaveClass(/\bis-green\b/)
    await expect(badge).toHaveClass(/\bis-sm\b/)
  })

  test('renders the value and no dot', async ({ page }) => {
    await page.mount(`<ds-badge value="3" label="3 unread"></ds-badge>`)
    const dsBadge = new DsBadge(page.locator('ds-badge'))

    await dsBadge.assertNotToBeDot()
    await dsBadge.assertToContainText('3')
  })

  // seam 2
  test('caps the value at max and exposes the label as the accessible text', async ({ page }) => {
    await page.mount(`<ds-badge value="150" label="150 unread messages"></ds-badge>`)
    const dsBadge = new DsBadge(page.locator('ds-badge'))

    await dsBadge.assertToContainText('99+')
    await dsBadge.assertVisibleTextHiddenFromAt()
    await dsBadge.assertScreenReaderText('150 unread messages')
  })

  test('respects a custom max', async ({ page }) => {
    await page.mount(`<ds-badge value="12" max="9" label="12 unread"></ds-badge>`)
    await new DsBadge(page.locator('ds-badge')).assertToContainText('9+')
  })

  // seam 4
  for (const size of ['xs', 'sm', 'base', 'lg']) {
    test(`renders the icon at size ${size}`, async ({ page }) => {
      await page.mount(`<ds-badge size="${size}" icon="bell" label="Alert"></ds-badge>`)
      await new DsBadge(page.locator('ds-badge')).assertIconName('bell')
    })
  }

  test('done shows a check icon', async ({ page }) => {
    await page.mount(`<ds-badge color="done" label="Step 1, completed"></ds-badge>`)
    await new DsBadge(page.locator('ds-badge')).assertIconName('check')
  })
})

test.describe('component warnings', () => {
  // seam 3
  test('warns once a number is shown without a label', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))

    await page.mount(`<ds-badge value="3"></ds-badge>`)
    await new DsBadge(page.locator('ds-badge')).assertToBeVisible()

    expect(warnings.some(w => w.includes('[ds-badge]'))).toBe(true)
  })

  test('does not warn for a list step badge', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))

    await page.mount(`<ds-list ordered><ds-item><ds-badge slot="icon" value="1"></ds-badge>Step</ds-item></ds-list>`)
    await new DsBadge(page.locator('ds-badge')).assertToBeVisible()

    expect(warnings.some(w => w.includes('[ds-badge]'))).toBe(false)
  })

  test('warns for a number badge in an unordered list item', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))

    await page.mount(`<ds-list><ds-item><ds-badge slot="icon" value="1"></ds-badge>Item</ds-item></ds-list>`)
    await new DsBadge(page.locator('ds-badge')).assertToBeVisible()

    expect(warnings.some(w => w.includes('[ds-badge]'))).toBe(true)
  })
})

test.describe('pulse', () => {
  test('pulses a finite number of times, 5 seconds at most', async ({ page }) => {
    await page.mount(`<ds-badge pulse value="3" label="3 unread"></ds-badge>`)
    const style = await page.locator('ds-badge').evaluate(el => {
      const cs = getComputedStyle(el, '::after')
      return { count: cs.animationIterationCount, duration: cs.animationDuration }
    })

    expect(style.count).not.toBe('infinite')
    expect(Number(style.count) * parseFloat(style.duration)).toBeLessThanOrEqual(5)
  })

  test('does not animate under prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`<ds-badge pulse value="3" label="3 unread"></ds-badge>`)

    expect(await page.locator('ds-badge').evaluate(el => getComputedStyle(el, '::after').animationName)).toBe('none')
  })
})

test.describe('list steps', () => {
  test('a step badge in an ordered list item is 32px (base)', async ({ page }) => {
    await page.mount(
      `<ds-list ordered><ds-item label="Step"><ds-badge slot="icon" value="1" label="Step 1"></ds-badge></ds-item></ds-list>`,
    )
    const dsBadge = new DsBadge(page.locator('ds-badge'))

    await dsBadge.assertHeight(32)
  })

  test('the step badges on the visual page are 32px', async ({ page }) => {
    await page.goto('/components/indicators/badge/test/badge.visual.html')
    await page.waitForFunction(() => document.querySelector('ds-badge.hydrated'))
    const steps = new DsBadge(page.locator('[data-testid="list"] ds-item:first-of-type ds-badge'))

    await steps.assertHeight(32)
  })
})

test.describe('glyph clipping', () => {
  test('the text is not clipped vertically', async ({ page }) => {
    await page.mount(`<ds-badge value="99" label="99"></ds-badge>`)

    await new DsBadge(page.locator('ds-badge')).assertNotClippedVertically()
  })
})

test.describe('visual fixture', () => {
  test('renders without page errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', err => errors.push(err.message))

    await page.goto('/components/indicators/badge/test/badge.visual.html')
    await page.waitForFunction(() => document.querySelector('ds-badge.hydrated'))

    expect(errors).toEqual([])
  })
})

test.describe('repair', () => {
  const collect = (page: import('@playwright/test').Page) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    return warnings
  }

  // CR6
  test('warns when the label is removed later', async ({ page }) => {
    const warnings = collect(page)
    await page.mount(`<ds-badge id="b" value="5" label="5 unread"></ds-badge>`)
    await new DsBadge(page.locator('ds-badge')).assertToBeVisible()
    expect(warnings.some(w => w.includes('[ds-badge]'))).toBe(false)

    await page.locator('#b').evaluate((el: HTMLDsBadgeElement) => (el.label = ''))

    await expect.poll(() => warnings.some(w => w.includes('[ds-badge]'))).toBe(true)
  })

  // A3
  for (const [name, markup] of [
    ['icon', `<ds-badge icon="bell"></ds-badge>`],
    ['dot', `<ds-badge></ds-badge>`],
    ['done', `<ds-badge color="done"></ds-badge>`],
    ['invalid', `<ds-badge color="invalid" icon="alert-triangle"></ds-badge>`],
    [
      'list step done',
      `<ds-list ordered><ds-item><ds-badge slot="icon" color="done"></ds-badge>Step</ds-item></ds-list>`,
    ],
  ]) {
    test(`warns for a ${name} badge without a label`, async ({ page }) => {
      const warnings = collect(page)
      await page.mount(markup)

      await expect.poll(() => warnings.some(w => w.includes('[ds-badge]'))).toBe(true)
    })
  }

  // P3
  test('the number uses tabular numbers and the DS locale format', async ({ page }) => {
    await page.mount(`<ds-badge value="1250" max="9999" label="1250"></ds-badge>`)
    const badge = page.locator('ds-badge #badge')

    await expect(badge).toHaveCSS('font-variant-numeric', /tabular-nums/)
    await expect(badge).toHaveText(/^1\D250$/)
  })

  // P4
  test('forced colors keep the shape with an outline, without forced-color-adjust none', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<ds-badge label="Unread"></ds-badge>`)
    const host = page.locator('ds-badge')

    await expect(host).not.toHaveCSS('forced-color-adjust', 'none')
    await expect(host).toHaveCSS('outline-style', 'solid')
  })

  // P6
  test('the pulse ring animates transform and opacity on a pseudo element', async ({ page }) => {
    await page.mount(`<ds-badge pulse value="3" label="3"></ds-badge>`)
    const name = await page.locator('ds-badge').evaluate(el => getComputedStyle(el, '::after').animationName)

    expect(name).toBe('pulse')
  })

  // P7
  test('does not leak a stacking context or hyphenation', async ({ page }) => {
    await page.mount(`<ds-badge value="3" label="3"></ds-badge>`)
    const host = page.locator('ds-badge')

    await expect(host).toHaveCSS('z-index', 'auto')
    await expect(host).toHaveCSS('hyphens', 'manual')
  })

  // A-2
  test('a dot in a color outside danger/primary/info/success warns but still renders', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await page.mount(
      `<ds-badge label="a"></ds-badge><ds-badge color="primary" label="a"></ds-badge><ds-badge color="info" label="a"></ds-badge><ds-badge color="success" label="a"></ds-badge><ds-badge id="bad" color="warning" label="a"></ds-badge>`,
    )

    await expect.poll(() => warnings.filter(w => w.includes('[ds-badge] A dot')).length).toBe(1)
    await expect(page.locator('#bad')).toBeVisible()
  })

  // A-2
  test('a dot in a button or tab is solid danger, not the tint, and keeps the white ring', async ({ page }) => {
    await page.mount(
      `<style>:root{--ds-badge-dot-size-ring:2px;--ds-badge-dot-color-ring:rgb(255, 255, 255)}</style>
       <ds-button id="b">x<ds-badge id="bd" label="a"></ds-badge></ds-button>
       <ds-button id="bi" inverted>x<ds-badge id="bdi" label="a"></ds-badge></ds-button>
       <ds-badge id="ref" label="a"></ds-badge>
       <ds-tabs><ds-tab name="t">x<ds-badge id="td" label="a"></ds-badge></ds-tab></ds-tabs>
       <ds-tabs inverted><ds-tab name="t">x<ds-badge id="tdi" label="a"></ds-badge></ds-tab></ds-tabs>`,
    )
    const bg = (id: string) => page.locator(id).evaluate(el => getComputedStyle(el).backgroundColor)
    const shadow = (id: string) => page.locator(id).evaluate(el => getComputedStyle(el).boxShadow)
    const solid = await bg('#ref')

    expect(await bg('#bd')).toBe(solid)
    expect(await bg('#td')).toBe(solid)
    expect(await shadow('#bd')).toContain('rgb(255')
    expect(await shadow('#td')).toContain('rgb(255')
    expect(await shadow('#bdi')).toContain('rgb(255, 255, 255)')
    expect(await shadow('#tdi')).toContain('rgb(255, 255, 255)')
  })

  // A-6
  test('every dot draws the white ring, also in a default button; a number badge has none', async ({ page }) => {
    await page.mount(
      `<ds-badge id="plain" label="a"></ds-badge><ds-badge id="num" value="3" label="3"></ds-badge><ds-button id="b">x<ds-badge id="inbtn" label="a"></ds-badge></ds-button>`,
    )
    const shadow = (id: string) => page.locator(id).evaluate(el => getComputedStyle(el).boxShadow)

    expect(await shadow('#plain')).toMatch(/rgb\(255, 255, 255\) 0px 0px 0px [1-9]/)
    expect(await shadow('#inbtn')).toMatch(/rgb\(255, 255, 255\) 0px 0px 0px [1-9]/)
    expect(await shadow('#num')).not.toMatch(/rgb\(255/)
  })
})
