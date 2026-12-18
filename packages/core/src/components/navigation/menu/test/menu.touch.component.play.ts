import { DsPage, expect, mountAnimated, recordMotion, test } from '@helvetia-design/playwright'

// the default language is German
const BACK = 'Zurück'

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

    await expect(spy).toHaveReceivedEventDetail({ value: 'b' })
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
      <ds-menu slot="submenu">
        <ds-menu-item value="image">Image</ds-menu-item>
        <ds-menu-item value="video">Video</ds-menu-item>
      </ds-menu>
    </ds-menu-item>
  `

  const drillIntoMedia = async (page: DsPage) => {
    const mounted = await mountTouch(page, TREE)
    await mounted.trigger.click()
    await page.getByRole('menuitem', { name: 'Media' }).click()
    await expect(page.getByRole('menuitem', { name: 'Image' })).toBeFocused()
    return mounted
  }

  test('a submenu replaces the list in the same drawer, under a back button and its name', async ({ page }) => {
    const { dialog } = await drillIntoMedia(page)

    await expect(page.locator('ds-drawer')).toHaveCount(1)
    await expect(dialog).toHaveAttribute('open', '')
    await expect(page.getByRole('menu', { name: 'Media' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Video' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Text block' })).toBeHidden()
    await expect(page.getByRole('menuitem', { name: 'Media' })).toBeHidden()
    await expect(page.getByRole('button', { name: BACK })).toBeVisible()
    await expect(page.locator('ds-menu[slot="submenu"]').getByText('Media', { exact: true })).toBeVisible()
  })

  test('the back button returns to the parent list and its item', async ({ page }) => {
    const { dialog } = await drillIntoMedia(page)

    await page.getByRole('button', { name: BACK }).click()

    await expect(page.getByRole('menuitem', { name: 'Text block' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Media' })).toBeFocused()
    await expect(page.getByRole('menuitem', { name: 'Image' })).toBeHidden()
    await expect(page.getByRole('button', { name: BACK })).toBeHidden()
    await expect(dialog).toHaveAttribute('open', '')
  })

  test('ArrowLeft returns to the parent list too', async ({ page }) => {
    await drillIntoMedia(page)

    await page.keyboard.press('ArrowLeft')

    await expect(page.getByRole('menuitem', { name: 'Media' })).toBeFocused()
    await expect(page.getByRole('menuitem', { name: 'Text block' })).toBeVisible()
  })

  test('Tab moves between the back button and the list', async ({ page }) => {
    const { dialog } = await drillIntoMedia(page)

    await page.keyboard.press('Shift+Tab')
    await expect(page.getByRole('button', { name: BACK })).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(page.getByRole('menuitem', { name: 'Image' })).toBeFocused()

    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Media' })).toBeFocused()
    await expect(dialog).toHaveAttribute('open', '')
  })

  test('the arrow keys reach the back button above the first item', async ({ page }) => {
    await drillIntoMedia(page)
    const back = page.getByRole('button', { name: BACK })

    await page.keyboard.press('ArrowUp')
    await expect(back).toBeFocused()

    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: 'Image' })).toBeFocused()

    await page.keyboard.press('End')
    await page.keyboard.press('ArrowDown')
    await expect(back).toBeFocused()

    await page.keyboard.press('ArrowUp')
    await expect(page.getByRole('menuitem', { name: 'Video' })).toBeFocused()
  })

  test('choosing in a submenu closes the drawer', async ({ page }) => {
    const { menu, dialog } = await drillIntoMedia(page)
    const spy = await page.locator('ds-menu#menu').spyOnEvent('dsMenuItemSelect')

    await page.getByRole('menuitem', { name: 'Video' }).click()

    await expect(spy).toHaveReceivedEventDetail({ value: 'video' })
    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(menu).not.toHaveAttribute('open')
  })

  test('Escape in a submenu closes the whole drawer', async ({ page }) => {
    const { menu, dialog } = await drillIntoMedia(page)

    await page.keyboard.press('Escape')

    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(menu).not.toHaveAttribute('open')
  })

  test('reopening the drawer starts at the first level', async ({ page }) => {
    const { trigger } = await drillIntoMedia(page)
    await page.keyboard.press('Escape')

    await trigger.click()

    await expect(page.getByRole('menuitem', { name: 'Text block' })).toBeFocused()
    await expect(page.getByRole('button', { name: BACK })).toBeHidden()
  })
})

test.describe('submenu motion', () => {
  const TREE = `
    <ds-button data-menu="menu">Insert</ds-button>
    <ds-menu id="menu">
      <ds-menu-item value="text">Text block</ds-menu-item>
      <ds-menu-item>
        Media
        <ds-menu slot="submenu">
          <ds-menu-item value="image">Image</ds-menu-item>
        </ds-menu>
      </ds-menu-item>
    </ds-menu>
  `

  const drillAndRecord = async (page: DsPage) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await mountAnimated(page, TREE)
    await page.getByRole('button', { name: 'Insert' }).click()
    await expect(page.getByRole('menuitem', { name: 'Text block' })).toBeFocused()
    // a level only slides in once the list it replaces has slid out
    const forward = recordMotion(page, 1000)
    await page.getByRole('menuitem', { name: 'Media' }).click()
    const forwardMotion = await forward
    await expect(page.getByRole('menuitem', { name: 'Image' })).toBeFocused()
    // the parent list only returns once the level has slid out
    const back = recordMotion(page, 1000)
    await page.getByRole('button', { name: BACK }).click()
    return { forward: forwardMotion, back: await back }
  }

  test('the submenu slides in from the end, the parent list back in from the start', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })

    const { forward, back } = await drillAndRecord(page)

    expect(forward).toContain('menu-level-in-from-end')
    expect(back).toContain('menu-level-in-from-start')
  })

  test('the drawer never scrolls sideways while a level slides', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 375, height: 700 })
    await mountAnimated(page, TREE)
    await page.getByRole('button', { name: 'Insert' }).click()
    await expect(page.getByRole('menuitem', { name: 'Text block' })).toBeFocused()
    // Any scroll container, shadow trees included, that would show a horizontal scrollbar.
    const sideways = page.evaluate(
      () =>
        new Promise<string[]>(resolve => {
          const all = (root: Document | ShadowRoot): Element[] =>
            Array.from(root.querySelectorAll('*')).flatMap(el => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])])
          const found = new Set<string>()
          const end = performance.now() + 1200
          const tick = () => {
            for (const el of all(document)) {
              const overflowX = getComputedStyle(el).overflowX
              if ((overflowX === 'auto' || overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1) {
                found.add(`${el.tagName.toLowerCase()}.${el.className}`)
              }
            }
            performance.now() < end ? requestAnimationFrame(tick) : resolve([...found])
          }
          requestAnimationFrame(tick)
        }),
    )

    await page.getByRole('menuitem', { name: 'Media' }).click()
    await expect(page.getByRole('menuitem', { name: 'Image' })).toBeFocused()
    await page.getByRole('button', { name: BACK }).click()

    expect(await sideways).toEqual([])
  })

  test('only fades under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })

    const { forward, back } = await drillAndRecord(page)

    expect(forward).toEqual(expect.arrayContaining(['menu-level-fade-in']))
    expect([...forward, ...back]).not.toContain('menu-level-in-from-end')
    expect([...forward, ...back]).not.toContain('menu-level-in-from-start')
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
