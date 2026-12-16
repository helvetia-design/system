import { DsMenu, mountSsr, test } from '@helvetia-design/playwright'
import { renderToString } from '@helvetia-design/core/hydrate'

test.describe('ssr', () => {
  test('renders and hydrates', async ({ page }, testInfo) => {
    await mountSsr(
      page,
      `
        <ds-button id="trigger" data-menu="menu">Open</ds-button>
        <ds-menu id="menu" label="Menu">
          <ds-menu-item value="a">Item A</ds-menu-item>
          <ds-menu-item value="b">Item B</ds-menu-item>
        </ds-menu>
      `,
      renderToString,
      testInfo,
    )

    const menu = new DsMenu(page.locator('ds-menu'))
    await menu.assertToBeClosed()
  })
})
