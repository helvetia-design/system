import { DsContent, type DsPage, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-content>Hello World</ds-content>
    `)

    const dsContent = new DsContent(page.locator('ds-content'))

    await dsContent.assertToBeVisible()
    await dsContent.assertToContainText('Hello World')
  })

  for (const [attribute, flexDirection] of [
    ['direction="row"', 'row'],
    ['direction="column"', 'column'],
    ['direction="row-reverse"', 'row-reverse'],
    ['direction="column-reverse"', 'column-reverse'],
    ['layout="horizontal"', 'row'],
    ['layout="vertical"', 'column'],
    ['layout="horizontal-reverse"', 'row-reverse'],
    ['layout="vertical-reverse"', 'column-reverse'],
  ]) {
    test(`should render ${attribute} as ${flexDirection}`, async ({ page }) => {
      await page.mount(`
        <ds-content ${attribute}><span>one</span><span>two</span></ds-content>
      `)

      await expect(page.locator('ds-content')).toHaveCSS('flex-direction', flexDirection)
    })
  }

  for (const [attribute, hostClass] of [
    ['direction="row"', 'as-row'],
    ['direction="column"', 'as-col'],
    ['direction="row-reverse"', 'as-row-reverse'],
    ['direction="column-reverse"', 'as-col-reverse'],
    ['layout="horizontal"', 'as-row'],
    ['layout="vertical"', 'as-col'],
    ['layout="horizontal-reverse"', 'as-row-reverse'],
    ['layout="vertical-reverse"', 'as-col-reverse'],
  ]) {
    test(`should map ${attribute} to ${hostClass}`, async ({ page }) => {
      await page.mount(`<ds-content ${attribute}><span>one</span></ds-content>`)

      await expect(page.locator('ds-content')).toHaveClass(new RegExp(`(^|\\s)${hostClass}(\\s|$)`))
    })
  }

  test('should let layout win over direction', async ({ page }) => {
    await page.mount(`<ds-content direction="row" layout="vertical"><span>one</span></ds-content>`)

    await expect(page.locator('ds-content')).toHaveClass(/(^|\s)as-col(\s|$)/)
    await expect(page.locator('ds-content')).not.toHaveClass(/(^|\s)as-row(\s|$)/)
  })

  test('should map a multi-word alignment to a hyphenated class', async ({ page }) => {
    await page.mount(`<ds-content alignment="top start"><span>one</span></ds-content>`)

    await expect(page.locator('ds-content')).toHaveClass(/(^|\s)align-top-start(\s|$)/)
  })

  test('should let the alignment prop win over align', async ({ page }) => {
    await page.mount(`<ds-content align="start" alignment="bottom center"><span>one</span></ds-content>`)

    await expect(page.locator('ds-content')).toHaveClass(/(^|\s)align-bottom-center(\s|$)/)
    await expect(page.locator('ds-content')).not.toHaveClass(/(^|\s)align-start(\s|$)/)
  })

  test('should not set an align class without align or alignment', async ({ page }) => {
    await page.mount(`<ds-content><span>one</span></ds-content>`)

    await expect(page.locator('ds-content')).not.toHaveClass(/align-/)
  })

  test('should map textAlign to a text class', async ({ page }) => {
    await page.mount(`<ds-content text-align="center"><span>one</span></ds-content>`)

    await expect(page.locator('ds-content')).toHaveClass(/(^|\s)text-center(\s|$)/)
  })

  test.describe('deprecation warnings', () => {
    const collectWarnings = (page: DsPage) => {
      const warnings: string[] = []
      page.on('console', message => {
        if (message.type() === 'warning') warnings.push(message.text())
      })
      return warnings
    }

    test('should warn once about layout, also for the initial attribute', async ({ page }) => {
      const warnings = collectWarnings(page)
      await page.mount(`<ds-content layout="horizontal"><span>one</span></ds-content>`)
      await page.locator('ds-content').evaluate((el: HTMLDsContentElement) => (el.layout = 'vertical'))
      await page.waitForChanges()

      const layoutWarnings = warnings.filter(text => text.includes('[ds-content] `layout` is deprecated'))
      expect(layoutWarnings).toHaveLength(1)
      expect(layoutWarnings[0]).toContain('Use `direction` instead. Removed in 1.0.0.')
    })

    test('should warn once about alignment, also for the initial attribute', async ({ page }) => {
      const warnings = collectWarnings(page)
      await page.mount(`<ds-content alignment="center"><span>one</span></ds-content>`)
      await page.locator('ds-content').evaluate((el: HTMLDsContentElement) => (el.alignment = 'end'))
      await page.waitForChanges()

      const alignmentWarnings = warnings.filter(text => text.includes('[ds-content] `alignment` is deprecated'))
      expect(alignmentWarnings).toHaveLength(1)
      expect(alignmentWarnings[0]).toContain('Use `align` instead. Removed in 1.0.0.')
    })

    test('should not warn without deprecated props', async ({ page }) => {
      const warnings = collectWarnings(page)
      await page.mount(`<ds-content direction="row" align="center"><span>one</span></ds-content>`)

      expect(warnings.filter(text => text.includes('deprecated'))).toEqual([])
    })
  })
})
