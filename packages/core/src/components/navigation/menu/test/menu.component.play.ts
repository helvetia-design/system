import { DsMenu, expect, mountAnimated, recordMotion, test } from '@helvetia-design/playwright'

const ITEMS = `
  <ds-menu-item value="a">Item A</ds-menu-item>
  <ds-menu-item value="b">Item B</ds-menu-item>
  <ds-menu-item value="c">Item C</ds-menu-item>
`

test.describe('initial state', () => {
  test('renders closed by default', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await menu.assertToBeClosed()
  })

  test('sets aria-haspopup and aria-expanded on a wired trigger', async ({ page }) => {
    await page.mount(`
      <ds-button id="trigger" data-menu="menu">Open</ds-button>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    const trigger = page.locator('ds-button#trigger')
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  test('a slotted ds-divider becomes role=separator', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu">
        <ds-menu-item value="a">Item A</ds-menu-item>
        <ds-divider></ds-divider>
        <ds-menu-item value="b">Item B</ds-menu-item>
      </ds-menu>
    `)
    await expect(page.locator('ds-divider')).toHaveAttribute('role', 'separator')
  })

  test('a ds-divider ends where the rounded item highlight starts', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu" open>
        <ds-menu-item value="a">Item A</ds-menu-item>
        <ds-divider></ds-divider>
        <ds-menu-item value="b">Item B</ds-menu-item>
      </ds-menu>
    `)
    const item = page.locator('ds-menu-item').first()
    await expect(item).toBeVisible()
    const radius = await item
      .locator('[part="item"]')
      .evaluate(el => parseFloat(getComputedStyle(el).borderTopLeftRadius))
    const itemBox = (await item.boundingBox())!
    const dividerBox = (await page.locator('ds-divider').boundingBox())!

    expect(radius).toBeGreaterThan(0)
    expect(dividerBox.x - itemBox.x).toBeCloseTo(radius, 0)
    expect(itemBox.x + itemBox.width - (dividerBox.x + dividerBox.width)).toBeCloseTo(radius, 0)
  })
})

test.describe('accessible name', () => {
  test('without a label the menu is named after its trigger', async ({ page }) => {
    await page.mount(`
      <ds-button icon-right="caret-down" data-menu="menu">Save</ds-button>
      <ds-menu id="menu">${ITEMS}</ds-menu>
    `)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('menu', { name: 'Save' })).toBeVisible()
  })

  test('the trigger aria-label wins over its text', async ({ page }) => {
    await page.mount(`
      <ds-button icon="menu-dots" aria-label="More actions" data-menu="menu"></ds-button>
      <ds-menu id="menu">${ITEMS}</ds-menu>
    `)
    await page.getByRole('button', { name: 'More actions' }).click()
    await expect(page.getByRole('menu', { name: 'More actions' })).toBeVisible()
  })

  test('a label overrides the name taken from the trigger', async ({ page }) => {
    await page.mount(`
      <ds-button data-menu="menu">Save</ds-button>
      <ds-menu id="menu" label="Save options">${ITEMS}</ds-menu>
    `)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByRole('menu', { name: 'Save options' })).toBeVisible()
  })

  test('a submenu without a label is named after its item', async ({ page }) => {
    await page.mount(`
      <ds-button data-menu="menu">Insert</ds-button>
      <ds-menu id="menu">
        <ds-menu-item>
          Media
          <ds-menu slot="submenu">
            <ds-menu-item value="image">Image</ds-menu-item>
          </ds-menu>
        </ds-menu-item>
      </ds-menu>
    `)
    await page.getByRole('button', { name: 'Insert' }).click()
    await page.getByRole('menuitem', { name: 'Media' }).click()
    await expect(page.getByRole('menu', { name: 'Media', exact: true })).toBeVisible()
  })
})

test.describe('programmatic API', () => {
  test('present() opens and focuses the first item', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))

    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await menu.assertToBeOpen()
    await expect(menu.item('Item A')).toBeFocused()
  })

  test("present('last') focuses the last item", async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))

    await page.evaluate(() => (document.getElementById('menu') as any).present('last'))

    await expect(menu.item('Item C')).toBeFocused()
  })

  test('dismiss() closes the menu', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await menu.assertToBeOpen()

    await page.evaluate(() => (document.getElementById('menu') as any).dismiss())

    await menu.assertToBeClosed()
  })

  test('toggle() flips open state', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))

    await page.evaluate(() => (document.getElementById('menu') as any).toggle())
    await menu.assertToBeOpen()

    await page.evaluate(() => (document.getElementById('menu') as any).toggle())
    await menu.assertToBeClosed()
  })
})

test.describe('events', () => {
  test('dsWillPresent and dsDidPresent target the menu element with the trigger in detail', async ({ page }) => {
    await page.mount(`
      <ds-button id="trigger" data-menu="menu">Open</ds-button>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))

    const events = page.evaluate(() => {
      const menuEl = document.getElementById('menu')!
      return new Promise<{
        will: { sameTarget: boolean; trigger: boolean }
        did: { sameTarget: boolean; trigger: boolean }
      }>(resolve => {
        const result = { will: null as any, did: null as any }
        menuEl.addEventListener('dsWillPresent', ((ev: CustomEvent) => {
          result.will = {
            sameTarget: ev.target === menuEl,
            trigger: ev.detail.trigger === document.getElementById('trigger'),
          }
        }) as EventListener)
        menuEl.addEventListener(
          'dsDidPresent',
          ((ev: CustomEvent) => {
            result.did = {
              sameTarget: ev.target === menuEl,
              trigger: ev.detail.trigger === document.getElementById('trigger'),
            }
            resolve(result)
          }) as EventListener,
          { once: true },
        )
      })
    })

    await page.locator('#trigger').click()

    expect(await events).toEqual({
      will: { sameTarget: true, trigger: true },
      did: { sameTarget: true, trigger: true },
    })
    await menu.assertToBeOpen()
  })

  test('dsWillDismiss and dsDidDismiss target the menu element with the trigger in detail', async ({ page }) => {
    await page.mount(`
      <ds-button id="trigger" data-menu="menu">Open</ds-button>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').click()
    await menu.assertToBeOpen()

    const events = page.evaluate(() => {
      const menuEl = document.getElementById('menu')!
      return new Promise<{
        will: { sameTarget: boolean; trigger: boolean }
        did: { sameTarget: boolean; trigger: boolean }
      }>(resolve => {
        const result = { will: null as any, did: null as any }
        menuEl.addEventListener('dsWillDismiss', ((ev: CustomEvent) => {
          result.will = {
            sameTarget: ev.target === menuEl,
            trigger: ev.detail.trigger === document.getElementById('trigger'),
          }
        }) as EventListener)
        menuEl.addEventListener(
          'dsDidDismiss',
          ((ev: CustomEvent) => {
            result.did = {
              sameTarget: ev.target === menuEl,
              trigger: ev.detail.trigger === document.getElementById('trigger'),
            }
            resolve(result)
          }) as EventListener,
          { once: true },
        )
      })
    })

    await page.locator('#trigger').click()

    expect(await events).toEqual({
      will: { sameTarget: true, trigger: true },
      did: { sameTarget: true, trigger: true },
    })
    await menu.assertToBeClosed()
  })
})

test.describe('trigger wiring', () => {
  test('opens on click via declarative data-menu, on any element', async ({ page }) => {
    await page.mount(`
      <a href="#" id="trigger" data-menu="menu">Account</a>
      <ds-menu id="menu" label="Account">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))

    await page.locator('#trigger').click()

    await menu.assertToBeOpen()
  })

  test('clicking an open declarative trigger closes the menu', async ({ page }) => {
    await page.mount(`
      <ds-button data-menu="menu">Open</ds-button>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.getByRole('button', { name: 'Open' }).click()
    await menu.assertToBeOpen()

    await page.getByRole('button', { name: 'Open' }).click()

    await menu.assertToBeClosed()
  })

  test('opens via the programmatic trigger property', async ({ page }) => {
    await page.mount(`
      <button id="trigger">Open</button>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    await page.evaluate(() => {
      const menu = document.getElementById('menu') as any
      menu.trigger = document.getElementById('trigger')
    })
    const menu = new DsMenu(page.locator('ds-menu'))

    await page.locator('#trigger').click()

    await menu.assertToBeOpen()
  })

  test('clicking a link trigger opens the menu without navigating', async ({ page }) => {
    await page.mount(`
      <a href="#navigated" id="trigger" data-menu="menu">Account</a>
      <ds-menu id="menu" label="Account">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))

    await page.locator('#trigger').click()

    await menu.assertToBeOpen()
    expect(await page.evaluate(() => location.hash)).toBe('')
  })

  test('Enter on a link trigger opens the menu without navigating', async ({ page }) => {
    await page.mount(`
      <a href="#navigated" id="trigger" data-menu="menu">Account</a>
      <ds-menu id="menu" label="Account">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').focus()

    await page.keyboard.press('Enter')

    await menu.assertToBeOpen()
    expect(await page.evaluate(() => location.hash)).toBe('')
  })

  test('Space on a link trigger opens the menu', async ({ page }) => {
    await page.mount(`
      <a href="#navigated" id="trigger" data-menu="menu">Account</a>
      <ds-menu id="menu" label="Account">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').focus()

    await page.keyboard.press('Space')

    await menu.assertToBeOpen()
    expect(await page.evaluate(() => location.hash)).toBe('')
  })

  test('Enter on a text input trigger opens the menu', async ({ page }) => {
    await page.mount(`
      <input type="text" id="trigger" data-menu="menu" aria-label="Search" />
      <ds-menu id="menu" label="Suggestions">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').focus()

    await page.keyboard.press('Enter')

    await menu.assertToBeOpen()
  })

  test('Space in a text input trigger types a space and does not open the menu', async ({ page }) => {
    await page.mount(`
      <input type="text" id="trigger" data-menu="menu" aria-label="Search" />
      <ds-menu id="menu" label="Suggestions">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').focus()

    await page.keyboard.type('a b')

    await expect(page.locator('#trigger')).toHaveValue('a b')
    await menu.assertToBeClosed()
  })

  test('ArrowDown on a non-self-activating trigger opens the menu with focus on the first item', async ({ page }) => {
    await page.mount(`
      <div id="trigger" tabindex="0" data-menu="menu">Open</div>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').focus()

    await page.keyboard.press('ArrowDown')

    await menu.assertToBeOpen()
    await expect(menu.item('Item A')).toBeFocused()
  })

  test('ArrowUp on a non-self-activating trigger opens the menu with focus on the last item', async ({ page }) => {
    await page.mount(`
      <div id="trigger" tabindex="0" data-menu="menu">Open</div>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').focus()

    await page.keyboard.press('ArrowUp')

    await menu.assertToBeOpen()
    await expect(menu.item('Item C')).toBeFocused()
  })
})

test.describe('selection', () => {
  test('clicking an item emits dsMenuItemSelect with its value and closes the menu', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    const spy = await menu.el.spyOnEvent('dsMenuItemSelect')
    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await menu.item('Item B').click()

    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 'b' })
    await menu.assertToBeClosed()
  })

  test('clicking a disabled item does not emit dsMenuItemSelect and keeps the menu open', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu">
        <ds-menu-item value="a">Item A</ds-menu-item>
        <ds-menu-item value="b" disabled>Item B</ds-menu-item>
      </ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    const spy = await menu.el.spyOnEvent('dsMenuItemSelect')
    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await menu.item('Item B').click()

    await expect(spy).toHaveReceivedEventTimes(0)
    await menu.assertToBeOpen()
  })

  test('the arrow keys skip a disabled item', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu">
        <ds-menu-item value="a">Item A</ds-menu-item>
        <ds-menu-item value="b" disabled>Item B</ds-menu-item>
        <ds-menu-item value="c">Item C</ds-menu-item>
      </ds-menu>
    `)
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await expect(page.getByRole('menuitem', { name: 'Item A' })).toBeFocused()

    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: 'Item C' })).toBeFocused()

    await page.keyboard.press('ArrowUp')
    await expect(page.getByRole('menuitem', { name: 'Item A' })).toBeFocused()
    await expect(page.getByRole('menuitem', { name: 'Item B' })).toHaveAttribute('aria-disabled', 'true')
  })

  test('opening, Home and End skip disabled items at the edges', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu">
        <ds-menu-item value="a" disabled>Item A</ds-menu-item>
        <ds-menu-item value="b">Item B</ds-menu-item>
        <ds-menu-item value="c">Item C</ds-menu-item>
        <ds-menu-item value="d" disabled>Item D</ds-menu-item>
      </ds-menu>
    `)
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await expect(page.getByRole('menuitem', { name: 'Item B' })).toBeFocused()

    await page.keyboard.press('End')
    await expect(page.getByRole('menuitem', { name: 'Item C' })).toBeFocused()

    await page.keyboard.press('Home')
    await expect(page.getByRole('menuitem', { name: 'Item B' })).toBeFocused()
  })

  test('typeahead skips a disabled item', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu">
        <ds-menu-item value="a">Apple</ds-menu-item>
        <ds-menu-item value="b" disabled>Banana</ds-menu-item>
        <ds-menu-item value="c">Blueberry</ds-menu-item>
      </ds-menu>
    `)
    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await page.keyboard.press('b')

    await expect(page.getByRole('menuitem', { name: 'Blueberry' })).toBeFocused()
  })

  test('clicking a disabled item neither takes focus nor highlights it', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu">
        <ds-menu-item value="a">Item A</ds-menu-item>
        <ds-menu-item value="b" disabled>Item B</ds-menu-item>
      </ds-menu>
    `)
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    const disabled = page.getByRole('menuitem', { name: 'Item B' })
    const background = () => disabled.evaluate(el => getComputedStyle(el).backgroundColor)
    await expect(page.getByRole('menuitem', { name: 'Item A' })).toBeFocused()
    const before = await background()

    await disabled.click({ force: true })

    await expect(page.getByRole('menuitem', { name: 'Item A' })).toBeFocused()
    await expect.poll(background).toBe(before)
  })

  test('pointing at a disabled item leaves the highlight where it was', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu">
        <ds-menu-item value="a">Item A</ds-menu-item>
        <ds-menu-item value="b" disabled>Item B</ds-menu-item>
      </ds-menu>
    `)
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await expect(page.getByRole('menuitem', { name: 'Item A' })).toBeFocused()

    await page.getByRole('menuitem', { name: 'Item B' }).hover()

    await expect(page.getByRole('menuitem', { name: 'Item A' })).toBeFocused()
  })
})

test.describe('keyboard navigation', () => {
  test('ArrowDown moves focus to the next item', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await page.keyboard.press('ArrowDown')

    await expect(menu.item('Item B')).toBeFocused()
  })

  test('ArrowUp moves focus to the previous item', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present('last'))

    await page.keyboard.press('ArrowUp')

    await expect(menu.item('Item B')).toBeFocused()
  })

  test('ArrowDown wraps from the last item to the first', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present('last'))

    await page.keyboard.press('ArrowDown')

    await expect(menu.item('Item A')).toBeFocused()
  })

  test('Home moves focus to the first item', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present('last'))

    await page.keyboard.press('Home')

    await expect(menu.item('Item A')).toBeFocused()
  })

  test('End moves focus to the last item', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await page.keyboard.press('End')

    await expect(menu.item('Item C')).toBeFocused()
  })

  test('Escape closes the menu and returns focus to the trigger', async ({ page }) => {
    await page.mount(`
      <button id="trigger" data-menu="menu">Open</button>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').click()
    await menu.assertToBeOpen()

    await page.keyboard.press('Escape')

    await menu.assertToBeClosed()
    await expect(page.locator('#trigger')).toBeFocused()
  })

  test('Escape returns focus to a ds-button trigger, so Enter reopens the menu', async ({ page }) => {
    await page.mount(`
      <ds-button data-menu="menu">Open</ds-button>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    const trigger = page.getByRole('button', { name: 'Open' })
    await trigger.focus()
    await page.keyboard.press('Enter')
    await menu.assertToBeOpen()

    await page.keyboard.press('Escape')

    await menu.assertToBeClosed()
    await expect(trigger).toBeFocused()
    await page.keyboard.press('Enter')
    await menu.assertToBeOpen()
  })

  test('a ds-button trigger announces the open state and turns its caret', async ({ page }) => {
    await page.mount(`
      <ds-button icon-right="caret-down" data-menu="menu">Save</ds-button>
      <ds-menu id="menu" label="Save options">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    const caret = page.locator('ds-button ds-icon[part="icon-right"]')
    await expect(page.getByRole('button', { name: 'Save', expanded: false })).toBeVisible()

    await page.getByRole('button', { name: 'Save' }).click()
    await menu.assertToBeOpen()
    await expect(page.getByRole('button', { name: 'Save', expanded: true })).toBeVisible()
    await expect(caret).toHaveClass(/turn-caret-down/)

    await page.keyboard.press('Escape')
    await menu.assertToBeClosed()
    await expect(page.getByRole('button', { name: 'Save', expanded: false })).toBeVisible()
    await expect(caret).not.toHaveClass(/turn-caret-down/)
  })

  test('selecting an item with Enter closes the menu and returns focus to the trigger', async ({ page }) => {
    await page.mount(`
      <button id="trigger" data-menu="menu">Open</button>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').focus()
    await page.keyboard.press('Enter')
    await expect(menu.item('Item A')).toBeFocused()

    await page.keyboard.press('Enter')

    await menu.assertToBeClosed()
    await expect(page.locator('#trigger')).toBeFocused()
  })

  test('Tab closes the menu', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await menu.assertToBeOpen()

    await page.keyboard.press('Tab')

    await menu.assertToBeClosed()
  })

  test('typeahead jumps focus to the item whose label starts with the typed letter', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Fruit">
        <ds-menu-item value="apple">Apple</ds-menu-item>
        <ds-menu-item value="apricot">Apricot</ds-menu-item>
        <ds-menu-item value="banana">Banana</ds-menu-item>
        <ds-menu-item value="basil">Basil</ds-menu-item>
        <ds-menu-item value="cherry">Cherry</ds-menu-item>
      </ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await page.keyboard.press('b')

    await expect(menu.item('Banana')).toBeFocused()

    await page.keyboard.press('a')

    await expect(menu.item('Banana')).toBeFocused()
  })
})

test.describe('pointer and keyboard highlight', () => {
  const itemStyle = (item: ReturnType<DsMenu['item']>) =>
    item.evaluate(el => {
      const style = getComputedStyle(el.shadowRoot!.querySelector('[part="item"]')!)
      return { background: style.backgroundColor, shadow: style.boxShadow }
    })

  test('the focused item is highlighted with a background, without a focus ring', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await page.keyboard.press('ArrowDown')

    await expect(menu.item('Item B')).toBeFocused()
    await expect.poll(() => itemStyle(menu.item('Item B'))).toMatchObject({ shadow: 'none' })
    const focused = await itemStyle(menu.item('Item B'))
    const idle = await itemStyle(menu.item('Item A'))
    expect(focused.background).not.toBe(idle.background)
  })

  test('moving the mouse onto an item focuses it', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await page.keyboard.press('ArrowDown')
    await expect(menu.item('Item B')).toBeFocused()

    await menu.item('Item C').hover()

    await expect(menu.item('Item C')).toBeFocused()
  })

  test('arrow keys continue from the item under the mouse', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await menu.item('Item B').hover()
    await page.keyboard.press('ArrowDown')

    await expect(menu.item('Item C')).toBeFocused()
  })

  test('only the focused item is highlighted while the mouse rests on another', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await menu.item('Item C').hover()
    await expect(menu.item('Item C')).toBeFocused()

    await page.keyboard.press('ArrowUp')

    await expect(menu.item('Item B')).toBeFocused()
    // Polls both rows together: Item A is still fading out from having focus on open.
    const backgrounds = async () =>
      Promise.all(['Item A', 'Item B', 'Item C'].map(async name => (await itemStyle(menu.item(name))).background))
    await expect
      .poll(async () => {
        const [a, b, c] = await backgrounds()
        return c === a && b !== a
      })
      .toBe(true)
  })

  test('keyboard navigation that scrolls the list under a resting mouse keeps focus', async ({ page }) => {
    const longItems = Array.from({ length: 30 }, (_, i) => `<ds-menu-item>Item ${i + 1}</ds-menu-item>`).join('')
    await page.setViewportSize({ width: 1280, height: 480 })
    await page.mount(`
      <button id="trigger" data-menu="menu">Open</button>
      <ds-menu id="menu" label="Long">${longItems}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').click()
    await menu.assertToBeOpen()
    await menu.item(/^Item 3$/).hover()
    await expect(menu.item(/^Item 3$/)).toBeFocused()

    await page.keyboard.press('End')
    await page.waitForTimeout(200)

    await expect(menu.item(/^Item 30$/)).toBeFocused()
  })
})

test.describe('long content', () => {
  const LONG_ITEMS = Array.from({ length: 30 }, (_, i) => `<ds-menu-item>Item ${i + 1}</ds-menu-item>`).join('')

  test('a menu taller than the viewport stays inside it', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 480 })
    await page.mount(`
      <button id="trigger" data-menu="menu">Open</button>
      <ds-menu id="menu" label="Long">${LONG_ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))

    await page.locator('#trigger').click()
    await menu.assertToBeOpen()

    await expect
      .poll(async () => {
        const box = await menu.panel.boundingBox()
        return box ? box.y + box.height : Infinity
      })
      .toBeLessThanOrEqual(480)
  })

  test('the last item of a long menu can be reached with the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 480 })
    await page.mount(`
      <button id="trigger" data-menu="menu">Open</button>
      <ds-menu id="menu" label="Long">${LONG_ITEMS}</ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').click()
    await menu.assertToBeOpen()

    await page.keyboard.press('End')

    await expect(menu.item(/^Item 30$/)).toBeInViewport({ ratio: 1 })
  })
})

test.describe('layout', () => {
  test('without start or end content the label sits right at the padding', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Menu" open>${ITEMS}</ds-menu>`)
    const item = page.getByRole('menuitem', { name: 'Item A' })
    await expect(item).toBeVisible()

    const { start, end } = await item.evaluate(el => {
      const box = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      const range = document.createRange()
      range.selectNodeContents(el.getRootNode() instanceof ShadowRoot ? (el.getRootNode() as ShadowRoot).host : el)
      const text = range.getBoundingClientRect()
      return {
        start: text.left - box.left - parseFloat(style.paddingLeft),
        end: box.right - parseFloat(style.paddingRight) - text.right,
      }
    })

    expect(start).toBeCloseTo(0, 0)
    expect(end).toBeGreaterThan(0)
  })
})

test.describe('items as links', () => {
  test('an item with href renders as a link', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu">
        <ds-menu-item href="https://example.com" target="_blank">Example</ds-menu-item>
      </ds-menu>
    `)
    const link = page.locator('ds-menu-item [part="item"]')
    await expect(link).toHaveAttribute('href', 'https://example.com')
    await expect(link).toHaveAttribute('target', '_blank')
  })

  test('only a link opening a new tab shows a link icon', async ({ page }) => {
    await page.mount(`
      <ds-menu id="menu" label="Menu">
        <ds-menu-item id="internal" href="/settings">Settings</ds-menu-item>
        <ds-menu-item id="external" href="https://example.com" target="_blank">Example</ds-menu-item>
        <ds-menu-item id="action" value="save">Save</ds-menu-item>
      </ds-menu>
    `)
    const endIcon = (id: string) => page.locator(`#${id} .end ds-icon`)
    await expect(endIcon('internal')).toHaveCount(0)
    await expect(endIcon('external')).toHaveAttribute('name', 'link')
    await expect(endIcon('external').locator('svg')).toBeAttached()
    await expect(endIcon('action')).toHaveCount(0)
  })

  test('link items fit the panel without scrolling sideways', async ({ page }) => {
    await page.mount(`
      <button id="trigger" data-menu="menu">Open</button>
      <ds-menu id="menu" label="Menu">
        <ds-menu-item href="https://example.com" target="_blank">Example</ds-menu-item>
        <ds-menu-item href="/settings">Settings</ds-menu-item>
      </ds-menu>
    `)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').click()
    await menu.assertToBeOpen()

    const list = page.locator('ds-menu .list')
    await expect.poll(() => list.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
  })
})

test.describe('nested submenus', () => {
  const TREE = `
    <ds-menu-item value="text">Text block</ds-menu-item>
    <ds-menu-item id="media-item">
      Media
      <ds-menu slot="submenu" label="Media">
        <ds-menu-item value="image">Image</ds-menu-item>
        <ds-menu-item value="video">Video</ds-menu-item>
      </ds-menu>
    </ds-menu-item>
  `

  test('closing a submenu with the keyboard keeps its item highlighted throughout', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await mountAnimated(page, `<ds-menu id="menu" label="Insert">${TREE}</ds-menu>`)
    const media = page.getByRole('menuitem', { name: 'Media' })
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await expect(page.getByRole('menuitem', { name: 'Text block' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('menuitem', { name: 'Image' })).toBeFocused()
    const highlight = await media.evaluate(el => getComputedStyle(el).backgroundColor)
    const backgrounds = media.evaluate(
      el =>
        new Promise<string[]>(resolve => {
          const seen = new Set<string>()
          const end = performance.now() + 600
          const tick = () => {
            seen.add(getComputedStyle(el).backgroundColor)
            performance.now() < end ? requestAnimationFrame(tick) : resolve([...seen])
          }
          requestAnimationFrame(tick)
        }),
    )

    await page.keyboard.press('Escape')

    expect(await backgrounds).toEqual([highlight])
    await expect(page.getByRole('menuitem', { name: 'Media' })).toBeFocused()
  })

  test('ArrowRight on an item with a submenu opens it and focuses the first item', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Insert">${TREE}</ds-menu>`)
    const root = new DsMenu(page.locator('ds-menu#menu'))
    const submenu = new DsMenu(page.locator('ds-menu[slot="submenu"]'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await page.keyboard.press('ArrowDown')

    await page.keyboard.press('ArrowRight')

    await submenu.assertToBeOpen()
    await expect(submenu.item('Image')).toBeFocused()
    await root.assertToBeOpen()
  })

  test('hovering a disabled item does not open its submenu', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Insert">${TREE}</ds-menu>`)
    const root = new DsMenu(page.locator('ds-menu#menu'))
    const submenu = new DsMenu(page.locator('ds-menu[slot="submenu"]'))
    await page.locator('#media-item').evaluate(el => ((el as any).disabled = true))
    await page.evaluate(() => (document.getElementById('menu') as any).present())

    await root.item('Media').hover()
    await page.waitForTimeout(250)

    await submenu.assertToBeClosed()
  })

  test('ArrowLeft in a submenu closes it and returns focus to the parent item', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Insert">${TREE}</ds-menu>`)
    const submenu = new DsMenu(page.locator('ds-menu[slot="submenu"]'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    await submenu.assertToBeOpen()

    await page.keyboard.press('ArrowLeft')

    await submenu.assertToBeClosed()
    await expect(page.getByRole('menuitem', { name: 'Media', exact: true })).toBeFocused()
  })

  test('Escape in a submenu closes only the submenu, not the root menu', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Insert">${TREE}</ds-menu>`)
    const root = new DsMenu(page.locator('ds-menu#menu'))
    const submenu = new DsMenu(page.locator('ds-menu[slot="submenu"]'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    await submenu.assertToBeOpen()

    await page.keyboard.press('Escape')

    await submenu.assertToBeClosed()
    await root.assertToBeOpen()
  })

  test('selecting a submenu item closes the whole chain', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Insert">${TREE}</ds-menu>`)
    const root = new DsMenu(page.locator('ds-menu#menu'))
    const submenu = new DsMenu(page.locator('ds-menu[slot="submenu"]'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    await submenu.assertToBeOpen()

    await submenu.item('Image').click()

    await submenu.assertToBeClosed()
    await root.assertToBeClosed()
  })

  test('hovering a sibling item closes an already open submenu', async ({ page }) => {
    await page.mount(`<ds-menu id="menu" label="Insert">${TREE}</ds-menu>`)
    const root = new DsMenu(page.locator('ds-menu#menu'))
    const submenu = new DsMenu(page.locator('ds-menu[slot="submenu"]'))
    await page.evaluate(() => (document.getElementById('menu') as any).present())
    await root.item('Media').hover()
    await page.waitForTimeout(250)
    await submenu.assertToBeOpen()

    await root.item('Text block').hover()
    await page.waitForTimeout(250)

    await submenu.assertToBeClosed()
  })
})

test.describe('open animation', () => {
  // Like ds-select and ds-datepicker, the panel unfolds from the edge next to its trigger.
  const mountMenu = (page: Parameters<typeof mountAnimated>[0], spacer = '') =>
    mountAnimated(
      page,
      `${spacer}<button id="trigger" data-menu="menu">Open</button>
      <ds-menu id="menu" label="Menu">${ITEMS}</ds-menu>`,
    )

  const openAndRecord = async (page: Parameters<typeof mountAnimated>[0]) => {
    const motion = recordMotion(page)
    await page.locator('#trigger').click()
    return motion
  }

  test('unfolds and fades in', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await mountMenu(page)

    const motion = await openAndRecord(page)

    expect(motion).toContain('transform')
    expect(motion).toContain('opacity')
    await expect(new DsMenu(page.locator('ds-menu')).panel).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)')
  })

  test('only fades in under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mountMenu(page)

    const motion = await openAndRecord(page)

    expect(motion).not.toContain('transform')
    expect(motion).toContain('opacity')
  })

  test('unfolds from its top edge below the trigger', async ({ page }) => {
    await mountMenu(page)
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').click()
    await menu.assertToBeOpen()

    const originY = await menu.panel.evaluate(el => getComputedStyle(el).transformOrigin.split(' ')[1])
    expect(originY).toBe('0px')
  })

  test('unfolds from its bottom edge when it flips above the trigger', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 })
    await mountMenu(page, '<div style="height: 360px"></div>')
    const menu = new DsMenu(page.locator('ds-menu'))
    await page.locator('#trigger').click()
    await menu.assertToBeOpen()

    const { originY, height } = await menu.panel.evaluate(el => ({
      originY: getComputedStyle(el).transformOrigin.split(' ')[1],
      height: `${(el as HTMLElement).offsetHeight}px`,
    }))
    expect(originY).toBe(height)
  })
})
