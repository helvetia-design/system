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
