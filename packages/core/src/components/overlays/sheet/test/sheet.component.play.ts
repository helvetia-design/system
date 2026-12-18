import { DsSheet, expect, test } from '@helvetia-design/playwright'
import type { Page } from '@playwright/test'

/** Resolves a design token through a probe element, so the expectation follows token and brand changes. */
async function resolveToken(page: Page, cssProperty: string, token: string): Promise<string> {
  return page.evaluate(
    ([property, name]) => {
      const defined = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
      if (!defined) throw new Error(`${name} is not defined`)
      const probe = document.createElement('div')
      probe.style.position = 'fixed'
      probe.style.setProperty(property, `var(${name})`)
      document.body.append(probe)
      const resolved = getComputedStyle(probe).getPropertyValue(property)
      probe.remove()
      return resolved
    },
    [cssProperty, token],
  )
}

test.describe('component', () => {
  test('should render default slot content', async ({ page }) => {
    await page.mount(`
      <ds-sheet style="position: relative">Sheet content</ds-sheet>
    `)

    const dsSheet = new DsSheet(page.locator('ds-sheet'))

    await dsSheet.assertToBeVisible()
    await dsSheet.assertToContainText('Sheet content')
  })

  test('should default to the default container width', async ({ page }) => {
    await page.mount(`
      <ds-sheet style="position: relative">Sheet content</ds-sheet>
    `)

    const dsSheet = new DsSheet(page.locator('ds-sheet'))

    await dsSheet.assertToBeDefaultContainer()
  })

  test('should render a default background color', async ({ page }) => {
    await page.mount(`
      <ds-sheet style="position: relative">Sheet content</ds-sheet>
    `)

    const dsSheet = new DsSheet(page.locator('ds-sheet'))

    await expect(dsSheet.container).toHaveCSS(
      'background-color',
      await resolveToken(page, 'background-color', '--ds-sheet-background'),
    )
  })

  test('should render a default box shadow', async ({ page }) => {
    await page.mount(`
      <ds-sheet style="position: relative">Sheet content</ds-sheet>
    `)

    const dsSheet = new DsSheet(page.locator('ds-sheet'))

    await expect(dsSheet.container).toHaveCSS('box-shadow', await resolveToken(page, 'box-shadow', '--ds-sheet-shadow'))
  })

  test('should render a default border radius', async ({ page }) => {
    await page.mount(`
      <ds-sheet style="position: relative">Sheet content</ds-sheet>
    `)

    const dsSheet = new DsSheet(page.locator('ds-sheet'))

    await expect(dsSheet.container).toHaveCSS(
      'border-radius',
      await resolveToken(page, 'border-radius', '--ds-sheet-radius'),
    )
  })

  test('should default to the tokenized bottom position', async ({ page }) => {
    await page.mount(`
      <ds-sheet>Sheet content</ds-sheet>
    `)

    const dsSheet = new DsSheet(page.locator('ds-sheet'))

    await expect(dsSheet.el).toHaveCSS('bottom', await resolveToken(page, 'bottom', '--ds-sheet-position-bottom'))
  })

  test('should apply the fluid container width', async ({ page }) => {
    await page.mount(`
      <ds-sheet style="position: relative" container-size="fluid">Sheet content</ds-sheet>
    `)

    const dsSheet = new DsSheet(page.locator('ds-sheet'))

    await dsSheet.assertToBeFluidContainer()
  })

  test('should apply the compact container width', async ({ page }) => {
    await page.mount(`
      <ds-sheet style="position: relative" container-size="compact">Sheet content</ds-sheet>
    `)

    const dsSheet = new DsSheet(page.locator('ds-sheet'))

    await dsSheet.assertToBeCompactContainer()
  })
})

test.describe('deprecated --sheet-width-default', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should still be the whole max-width, gutter included', async ({ page }) => {
    await page.mount(`<ds-sheet style="position: relative; --sheet-width-default: 700px">Sheet content</ds-sheet>`)
    await expect(new DsSheet(page.locator('ds-sheet')).container).toHaveCSS('max-width', '700px')
  })
})

test.describe('container-size gutter', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  for (const [size, px] of [
    ['full', '32px'],
    ['narrow', '48px'],
    ['fluid', '32px'],
    ['compact', '48px'],
  ] as const) {
    test(`should map container-size="${size}" to the variant gutter`, async ({ page }) => {
      await page.mount(`<ds-sheet style="position: relative" container-size="${size}">Sheet content</ds-sheet>`)
      await expect(new DsSheet(page.locator('ds-sheet')).container).toHaveCSS('padding-left', px)
    })
  }
})

test.describe('container-size deprecated aliases', () => {
  test('should warn once and map compact to the narrow class', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', m => m.type() === 'warning' && warnings.push(m.text()))
    await page.mount(`<ds-sheet style="position: relative" container-size="compact">Sheet content</ds-sheet>`)
    await expect(new DsSheet(page.locator('ds-sheet')).container).toHaveClass(/is-narrow/)
    expect(warnings.filter(w => w.includes('ds-sheet') && w.includes('"narrow"'))).toHaveLength(1)
  })

  test('should map new values to their classes without warning', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', m => m.type() === 'warning' && warnings.push(m.text()))
    await page.mount(`<ds-sheet style="position: relative" container-size="full">Sheet content</ds-sheet>`)
    await expect(new DsSheet(page.locator('ds-sheet')).container).toHaveClass(/is-full/)
    expect(warnings.filter(w => w.includes('ds-sheet'))).toHaveLength(0)
  })
})

test.describe('--sheet-padding', () => {
  test('should apply as the whole padding when set', async ({ page }) => {
    await page.mount(`<ds-sheet style="position: relative; --sheet-padding: 10px 20px">Sheet content</ds-sheet>`)
    const c = new DsSheet(page.locator('ds-sheet')).container
    await expect(c).toHaveCSS('padding-top', '10px')
    await expect(c).toHaveCSS('padding-left', '20px')
  })

  test('should use the container gutter when unset', async ({ page }) => {
    await page.mount(`<ds-sheet style="position: relative">Sheet content</ds-sheet>`)
    const c = new DsSheet(page.locator('ds-sheet')).container
    await expect(c).not.toHaveCSS('padding-left', '0px')
  })

  test('should warn only once when the deprecated value changes', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', m => m.type() === 'warning' && warnings.push(m.text()))
    await page.mount(`<ds-sheet style="position: relative" container-size="compact">Sheet content</ds-sheet>`)
    await page.evaluate(() => document.querySelector('ds-sheet')!.setAttribute('container-size', 'fluid'))
    await expect(new DsSheet(page.locator('ds-sheet')).container).toHaveClass(/is-full/)
    expect(warnings.filter(w => w.includes('ds-sheet'))).toHaveLength(1)
  })
})
