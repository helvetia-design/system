import { DsPage, expect, test } from '@helvetia-design/playwright'

const ITEMS = `
  <ds-menu-item value="a">Item A</ds-menu-item>
  <ds-menu-item value="b">Item B</ds-menu-item>
`

const mountTouch = async (page: DsPage, items = ITEMS) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.mount(`
    <ds-button icon-right="caret-down" data-menu="menu">Save</ds-button>
    <ds-menu id="menu" label="Save options">${items}</ds-menu>
  `)
  const menu = page.locator('ds-menu#menu')
  return { menu, dialog: menu.locator('ds-drawer dialog').first(), trigger: page.getByRole('button', { name: 'Save' }) }
}

test.describe('rendering', () => {
  test('renders a drawer at the touch breakpoint and a popup on desktop', async ({ page }) => {
    const { menu } = await mountTouch(page)
    await expect(menu.locator('ds-drawer')).toHaveCount(1)
    await expect(menu.locator('ds-popup')).toHaveCount(0)

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(menu.locator('ds-drawer')).toHaveCount(0)
    await expect(menu.locator('ds-popup')).toHaveCount(1)
  })
})

test.describe('open and close', () => {
  test('opens a dialog named like the menu, with the items as a menu', async ({ page }) => {
    const { menu, dialog, trigger } = await mountTouch(page)
    await trigger.click()

    await expect(dialog).toHaveAttribute('open', '')
    await expect(menu.getByRole('dialog', { name: 'Save options' })).toBeVisible()
    await expect(menu.getByRole('menu', { name: 'Save options' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Item A' })).toBeVisible()
  })

  test('without a label the drawer and the menu are named after the trigger', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await page.mount(`
      <ds-button data-menu="menu">Save</ds-button>
      <ds-menu id="menu">${ITEMS}</ds-menu>
    `)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('dialog', { name: 'Save' })).toBeVisible()
    await expect(page.getByRole('menu', { name: 'Save' })).toBeVisible()
  })

  test('marks the trigger expanded and turns its caret while open', async ({ page }) => {
    const { trigger } = await mountTouch(page)
    const caret = page.locator('ds-button ds-icon[part="icon-right"]')
    await expect(page.getByRole('button', { name: 'Save', expanded: false })).toBeVisible()

    await trigger.click()
    await expect(page.getByRole('button', { name: 'Save', expanded: true })).toBeAttached()
    await expect(caret).toHaveClass(/turn-caret-down/)

    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Save', expanded: false })).toBeVisible()
    await expect(caret).not.toHaveClass(/turn-caret-down/)
  })

  test('selecting an item emits dsMenuItemSelect and closes the drawer', async ({ page }) => {
    const { menu, dialog, trigger } = await mountTouch(page)
    const spy = await page.locator('ds-menu').spyOnEvent('dsMenuItemSelect')
    await trigger.click()
    await page.getByRole('menuitem', { name: 'Item B' }).click()

    expect(spy).toHaveReceivedEventDetail({ value: 'b' })
    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(menu).not.toHaveAttribute('open')
  })

  test('emits the menu events with the trigger', async ({ page }) => {
    const { trigger } = await mountTouch(page)
    const present = await page.locator('ds-menu').spyOnEvent('dsDidPresent')
    const dismiss = await page.locator('ds-menu').spyOnEvent('dsDidDismiss')
    await trigger.click()
    await expect.poll(() => present.length).toBe(1)
    await page.keyboard.press('Escape')
    await expect.poll(() => dismiss.length).toBe(1)

    expect(present.firstEvent?.detail?.trigger).toBeTruthy()
    expect(dismiss.firstEvent?.detail?.trigger).toBeTruthy()
  })

  test('closes when the backdrop is tapped', async ({ page }) => {
    const { menu, dialog, trigger } = await mountTouch(page)
    const present = await page.locator('ds-menu').spyOnEvent('dsDidPresent')
    await trigger.click()
    await expect.poll(() => present.length).toBe(1)

    await page.mouse.click(10, 10)

    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(menu).not.toHaveAttribute('open')
  })
})

test.describe('submenus', () => {
  const TREE = `
    <ds-menu-item value="text">Text block</ds-menu-item>
    <ds-menu-item>
      Media
      <ds-menu slot="submenu" label="Media">
        <ds-menu-item value="image">Image</ds-menu-item>
        <ds-menu-item value="video">Video</ds-menu-item>
      </ds-menu>
    </ds-menu-item>
  `

  test('a submenu opens in its own drawer, and choosing in it closes both', async ({ page }) => {
    const { menu, dialog, trigger } = await mountTouch(page, TREE)
    const submenuDialog = page.locator('ds-menu[slot="submenu"] ds-drawer dialog')
    const spy = await page.locator('ds-menu#menu').spyOnEvent('dsMenuItemSelect')
    await trigger.click()
    await page.getByRole('menuitem', { name: 'Media' }).click()
    await expect(submenuDialog).toHaveAttribute('open', '')

    await page.getByRole('menuitem', { name: 'Video' }).click()

    expect(spy).toHaveReceivedEventDetail({ value: 'video' })
    await expect(submenuDialog).not.toHaveAttribute('open', '')
    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(menu).not.toHaveAttribute('open')
  })
})

test.describe('long content', () => {
  test('the last item of a long menu can be reached in the drawer', async ({ page }) => {
    const items = Array.from({ length: 30 }, (_, i) => `<ds-menu-item>Item ${i + 1}</ds-menu-item>`).join('')
    const { trigger } = await mountTouch(page, items)
    await trigger.click()
    await expect(page.getByRole('menuitem', { name: 'Item 1', exact: true })).toBeFocused()

    await page.keyboard.press('End')

    await expect(page.getByRole('menuitem', { name: 'Item 30' })).toBeInViewport({ ratio: 1 })
  })
})

test.describe('title, close and selected row', () => {
  test('shows the menu name as the drawer title and closes with the ×', async ({ page }) => {
    const { menu, dialog, trigger } = await mountTouch(page)
    await trigger.click()

    await expect(menu.locator('ds-drawer [part="title"]')).toHaveText('Save options')
    await menu.locator('ds-drawer ds-close').click()
    await expect(dialog).not.toHaveAttribute('open', '')
  })

  test('a selected item is a checked menuitemradio with a check icon, the others stay menuitems', async ({ page }) => {
    const { trigger } = await mountTouch(
      page,
      `<ds-menu-item value="a">Item A</ds-menu-item><ds-menu-item value="b" selected>Item B</ds-menu-item>`,
    )
    await trigger.click()

    const chosen = page.getByRole('menuitemradio', { name: 'Item B', checked: true })
    await expect(chosen).toBeVisible()
    await expect(chosen.locator('ds-icon[name="check"]')).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Item A' })).toBeVisible()
  })

  test('draws a separator between rows in the drawer, not after the last row nor in the desktop popup', async ({
    page,
  }) => {
    const { menu, trigger } = await mountTouch(page)
    const lineHeight = (name: string) =>
      page.getByRole('menuitem', { name }).evaluate(el => getComputedStyle(el, '::after').height)
    await trigger.click()
    expect(await lineHeight('Item A')).toBe('2px')

    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(menu.locator('ds-popup')).toHaveCount(1)
    await trigger.click()
    expect(await lineHeight('Item A')).toBe('0px')
  })
})
