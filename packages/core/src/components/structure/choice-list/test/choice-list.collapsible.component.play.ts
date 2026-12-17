import { DsChoiceList, expect, test } from '@helvetia-design/playwright'

const GROUPS = `
  <ds-choice-group label="Fruit" id="fruit">
    <ds-choice-item value="apple" label="Apple"></ds-choice-item>
    <ds-choice-item value="banana" label="Banana"></ds-choice-item>
  </ds-choice-group>
  <ds-choice-group label="Veg" id="veg">
    <ds-choice-item value="carrot" label="Carrot"></ds-choice-item>
    <ds-choice-item value="leek" label="Leek"></ds-choice-item>
  </ds-choice-group>
`
const mount = async (page: any, attrs = 'selection="single"') => {
  await page.mount(`<ds-choice-list accessible-name="Food" collapsible ${attrs}>${GROUPS}</ds-choice-list>`)
  return new DsChoiceList(page.locator('ds-choice-list'))
}
const toggle = (page: any, id: string) => page.locator(`#${id}`).locator('#toggle')

test.describe('collapsible groups', () => {
  test('host is a named group, each open group is its own listbox named by the heading', async ({ page }) => {
    await mount(page)
    await expect(page.locator('ds-choice-list')).toHaveAttribute('role', 'group')
    await expect(page.locator('#fruit').getByRole('listbox')).toHaveAccessibleName(/Fruit/)
    await expect(toggle(page, 'fruit')).toHaveAttribute('aria-expanded', 'true')
  })

  test('first group is open without a selection, the others are closed', async ({ page }) => {
    await mount(page)
    await expect(toggle(page, 'veg')).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('ds-choice-item[value="carrot"]')).toBeHidden()
  })

  test('the group holding the selected row is open', async ({ page }) => {
    await mount(page, 'selection="single" value="leek"')
    await expect(toggle(page, 'veg')).toHaveAttribute('aria-expanded', 'true')
    await expect(toggle(page, 'fruit')).toHaveAttribute('aria-expanded', 'false')
  })

  test('the heading button toggles and emits dsToggle with open', async ({ page }) => {
    await mount(page)
    const spy = await page.locator('#veg').spyOnEvent('dsToggle')
    await toggle(page, 'veg').click()
    await expect(toggle(page, 'veg')).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('ds-choice-item[value="carrot"]')).toBeVisible()
    expect(spy).toHaveReceivedEventDetail({ open: true })
  })

  test('any number of groups can be open', async ({ page }) => {
    await mount(page)
    await toggle(page, 'veg').click()
    await expect(toggle(page, 'fruit')).toHaveAttribute('aria-expanded', 'true')
  })

  test('Space and Enter on the heading toggle', async ({ page }) => {
    await mount(page)
    await toggle(page, 'veg').focus()
    await page.keyboard.press('Enter')
    await expect(toggle(page, 'veg')).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Space')
    await expect(toggle(page, 'veg')).toHaveAttribute('aria-expanded', 'false')
  })

  test('arrows move and wrap inside the open group only', async ({ page }) => {
    const list = await mount(page)
    await toggle(page, 'veg').click()
    await list.item('banana').focus()
    await list.press('ArrowDown')
    await list.assertFocused('apple')
    await list.press('End')
    await list.assertFocused('banana')
  })

  test('a folded group leaves the tab order, an open one keeps one tab stop', async ({ page }) => {
    const list = await mount(page)
    await expect(page.locator('ds-choice-item[tabindex="0"]')).toHaveCount(1)
    await toggle(page, 'veg').click()
    await expect(page.locator('ds-choice-item[tabindex="0"]')).toHaveCount(2)
    await toggle(page, 'veg').click()
    await expect(page.locator('ds-choice-item[tabindex="0"]')).toHaveCount(1)
    await list.item('apple').click()
    await list.assertSelected('apple')
  })

  test('multiple: the folded heading carries the selected count in its name, an open one does not', async ({
    page,
  }) => {
    await mount(page, 'selection="multiple" value="apple,banana"')
    await expect(toggle(page, 'fruit')).toHaveAccessibleName('Fruit')
    await expect(page.locator('#fruit').getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true')
    await toggle(page, 'fruit').click()
    await expect(toggle(page, 'fruit')).toHaveAccessibleName(/^Fruit\s*, 2 \S+/)
  })

  test('setting open from outside puts the rows in the tab order', async ({ page }) => {
    await mount(page)
    await page.locator('#veg').evaluate((el: any) => (el.open = true))
    await expect(page.locator('ds-choice-item[value="carrot"]')).toHaveAttribute('tabindex', '0')
  })

  test('reduced motion: the group opens and closes at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mount(page)
    await toggle(page, 'veg').click()
    await expect(page.locator('ds-choice-item[value="carrot"]')).toBeVisible()
    await expect(page.locator('#veg')).not.toHaveClass(/is-animating/)
    await toggle(page, 'veg').click()
    await expect(page.locator('ds-choice-item[value="carrot"]')).toBeHidden()
  })

  test('a row outside any group warns', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await page.mount(
      `<ds-choice-list accessible-name="Food" collapsible selection="single"><ds-choice-item value="a" label="A"></ds-choice-item></ds-choice-list>`,
    )
    await expect.poll(() => warnings.join()).toContain('inside a `ds-choice-group`')
  })

  test('the open attribute wins over the default', async ({ page }) => {
    await page.mount(
      `<ds-choice-list accessible-name="Food" collapsible selection="single" value="apple">
        <ds-choice-group label="Fruit" id="fruit"><ds-choice-item value="apple" label="Apple"></ds-choice-item></ds-choice-group>
        <ds-choice-group label="Veg" id="veg" open><ds-choice-item value="leek" label="Leek"></ds-choice-item></ds-choice-group>
      </ds-choice-list>`,
    )
    await expect(toggle(page, 'veg')).toHaveAttribute('aria-expanded', 'true')
  })

  test('none: a disclosure button over a nested list', async ({ page }) => {
    await mount(page, 'selection="none"')
    await expect(page.locator('ds-choice-list')).toHaveAttribute('role', 'list')
    await expect(toggle(page, 'fruit')).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#fruit').getByRole('list')).toHaveCount(1)
  })

  test('closing emits dsToggle with open false; setting open from outside and the default emit nothing', async ({
    page,
  }) => {
    await mount(page)
    const spy = await page.locator('#fruit').spyOnEvent('dsToggle')
    await page.locator('#veg').evaluate((el: any) => (el.open = true))
    expect(spy).not.toHaveReceivedEvent()
    await toggle(page, 'fruit').click()
    await expect(toggle(page, 'fruit')).toHaveAttribute('aria-expanded', 'false')
    expect(spy).toHaveReceivedEventDetail({ open: false })
    expect(spy).toHaveReceivedEventTimes(1)
  })

  test('Home, ArrowUp and typeahead stay inside the group', async ({ page }) => {
    const list = await mount(page)
    await toggle(page, 'veg').click()
    await list.item('banana').focus()
    await list.press('Home')
    await list.assertFocused('apple')
    await list.press('ArrowUp')
    await list.assertFocused('banana')
  })

  test('typeahead stays inside the group', async ({ page }) => {
    const list = await mount(page)
    await toggle(page, 'veg').click()
    await list.item('banana').focus()
    await page.keyboard.press('c')
    await list.assertFocused('banana')
  })

  test('typeahead finds a row of the same group', async ({ page }) => {
    const list = await mount(page)
    await toggle(page, 'veg').click()
    await expect(list.item('carrot')).toBeVisible()
    await list.item('carrot').focus()
    await list.assertFocused('carrot')
    await page.keyboard.press('l')
    await list.assertFocused('leek')
  })

  test('single: one value across groups', async ({ page }) => {
    const list = await mount(page, 'selection="single" value="apple"')
    await toggle(page, 'veg').click()
    await list.item('leek').click()
    await expect(page.locator('ds-choice-list')).toHaveJSProperty('value', 'leek')
    await list.assertSelected('leek')
    await expect(page.locator('ds-choice-item[value="apple"]')).toHaveAttribute('aria-selected', 'false')
  })

  test('multiple: the value lists rows of every open group in order', async ({ page }) => {
    const list = await mount(page, 'selection="multiple" value="banana"')
    await toggle(page, 'veg').click()
    await list.item('carrot').click()
    await expect(page.locator('ds-choice-list')).toHaveJSProperty('value', ['banana', 'carrot'])
  })

  test('a disabled group still folds, and its rows leave the tab stops', async ({ page }) => {
    await page.mount(
      `<ds-choice-list accessible-name="Food" collapsible selection="single">
        <ds-choice-group label="Fruit" id="fruit" disabled open><ds-choice-item value="apple" label="Apple"></ds-choice-item></ds-choice-group>
        <ds-choice-group label="Veg" id="veg" open><ds-choice-item value="leek" label="Leek"></ds-choice-item></ds-choice-group>
      </ds-choice-list>`,
    )
    await expect(page.locator('ds-choice-item[value="apple"]')).not.toHaveAttribute('tabindex', '0')
    await toggle(page, 'fruit').click()
    await expect(toggle(page, 'fruit')).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('ds-choice-item[value="leek"]')).toHaveAttribute('tabindex', '0')
  })

  test('a row appended to a closed group joins the pool when it opens', async ({ page }) => {
    await mount(page)
    await page.locator('#veg').evaluate((el: any) => {
      el.insertAdjacentHTML('beforeend', '<ds-choice-item value="kale" label="Kale"></ds-choice-item>')
    })
    await toggle(page, 'veg').click()
    await expect(page.locator('ds-choice-item[value="kale"]')).toBeVisible()
    await expect(page.locator('#veg ds-choice-item[tabindex="0"]')).toHaveCount(1)
  })

  test('a value that arrives after mount opens its group', async ({ page }) => {
    await mount(page)
    await expect(toggle(page, 'veg')).toHaveAttribute('aria-expanded', 'false')
    await page.locator('ds-choice-list').evaluate((el: any) => (el.value = 'leek'))
    await expect(toggle(page, 'veg')).toHaveAttribute('aria-expanded', 'true')
  })

  test('a value that arrives later leaves a group the user closed alone', async ({ page }) => {
    await mount(page)
    await toggle(page, 'veg').click()
    await toggle(page, 'veg').click()
    await page.locator('ds-choice-list').evaluate((el: any) => (el.value = 'leek'))
    await expect(toggle(page, 'veg')).toHaveAttribute('aria-expanded', 'false')
  })
})
