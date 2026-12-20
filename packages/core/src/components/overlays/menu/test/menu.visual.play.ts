import { DsMenu, expectScreenshot, screenshot, test } from '@helvetia-design/playwright'

const TAG = 'menu'

const VARIANTS: { testId: string; menuId: string }[] = [
  { testId: 'basic', menuId: 'menu-basic' },
  { testId: 'selected', menuId: 'menu-selected' },
  { testId: 'rich', menuId: 'menu-rich' },
  { testId: 'links', menuId: 'menu-links' },
  { testId: 'placements', menuId: 'menu-bottom-end' },
]

const image = screenshot(TAG)

test.describe('host', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.setupVisualTest(`/components/overlays/${TAG}/test/${TAG}.visual.html`)
  })

  VARIANTS.forEach(({ testId, menuId }) => {
    test(testId, async ({ page }) => {
      const section = page.getByTestId(testId)
      await section.getByRole('button').first().click()
      const menu = new DsMenu(page.locator(`ds-menu#${menuId}`))
      await menu.assertToBeOpen()
      await expectScreenshot(page.locator('body'), image(testId))
      await page.evaluate((id: string) => {
        const el = document.getElementById(id) as any
        return el?.dismiss()
      }, menuId)
      await menu.assertToBeClosed()
    })
  })

  test('submenu', async ({ page }) => {
    const section = page.getByTestId('submenu')
    await section.getByRole('button').first().click()
    const root = new DsMenu(page.locator('ds-menu#menu-tree'))
    await root.assertToBeOpen()
    await root.item('Media').hover()
    await page.waitForTimeout(250)
    await expectScreenshot(page.locator('body'), image('submenu'))
  })
})
