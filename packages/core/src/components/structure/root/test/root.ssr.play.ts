import { expect, mountSsr, test } from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'

test.describe('ssr', () => {
  test('renders and hydrates', async ({ page }, testInfo) => {
    await mountSsr(
      page,
      `<ds-root data-testid="target-root" brand="baloise" region="DE" language="fr"></ds-root>`,
      renderToString,
      testInfo,
    )

    const dsRoot = page.locator('[data-testid="target-root"]')
    await expect(dsRoot).toBeAttached()
    await expect(dsRoot).toHaveAttribute('ready', '')
  })

  test('server markup carries no grid overlay class and renders without errors', async ({ page }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(`${error.name}: ${error.message}`))

    const { html } = await renderToString(`<ds-root data-testid="target-root"></ds-root>`, {
      fullDocument: false,
      serializeShadowRoot: true,
      prettyHtml: false,
    })
    expect(html).not.toContain('ds-root--grid-overlay')

    await mountSsr(page, `<ds-root data-testid="target-root"></ds-root>`, renderToString, testInfo)
    await expect(page.locator('[data-testid="target-root"]')).toHaveAttribute('ready', '')
    expect(errors).toEqual([])
  })
})
