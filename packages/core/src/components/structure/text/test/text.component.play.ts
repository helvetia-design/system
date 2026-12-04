import { DsText, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-text>Hello World</ds-text>
    `)

    const dsText = new DsText(page.locator('ds-text'))

    await dsText.assertToBeVisible()
    await dsText.assertToContainText('Hello World')
  })

  test('should render a p by default', async ({ page }) => {
    await page.mount(`<ds-text>Hello World</ds-text>`)

    await expect(page.locator('ds-text [part=text]')).toHaveJSProperty('tagName', 'P')
  })

  test('should render a span when inline', async ({ page }) => {
    await page.mount(`<ds-text inline>Hello World</ds-text>`)

    await expect(page.locator('ds-text [part=text]')).toHaveJSProperty('tagName', 'SPAN')
  })

  for (const [attribute, hostClass] of [
    ['size="xs"', 'is-xs'],
    ['size="lg"', 'is-lg'],
    ['size="2xl"', 'is-2xl'],
    ['size="lead"', 'is-lead'],
    ['align="left"', 'is-left'],
    ['align="center"', 'is-center'],
    ['align="right"', 'is-right'],
    ['align="justify"', 'is-justify'],
    ['space="none"', 'has-space-none'],
    ['space="bottom"', 'has-space-bottom'],
    ['space="top"', 'has-space-top'],
    ['space="all"', 'has-space-all'],
  ]) {
    test(`should map ${attribute} to ${hostClass}`, async ({ page }) => {
      await page.mount(`<ds-text ${attribute}>Hello World</ds-text>`)

      await expect(page.locator('ds-text')).toHaveClass(new RegExp(`(^|\\s)${hostClass}(\\s|$)`))
    })
  }
})
