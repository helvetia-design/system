import { DsChoiceList, expect, test } from '@helvetia-design/playwright'

const GROUPS = `
  <ds-choice-item value="top" label="Top"></ds-choice-item>
  <ds-choice-group label="Fruit">
    <ds-choice-item value="apple" label="Apple"></ds-choice-item>
    <ds-choice-item value="banana" label="Banana"></ds-choice-item>
  </ds-choice-group>
  <ds-choice-group label="Veg" id="veg">
    <ds-choice-item value="carrot" label="Carrot"></ds-choice-item>
    <ds-choice-item value="leek" label="Leek"></ds-choice-item>
  </ds-choice-group>
`
const mount = async (page: any, attrs = 'selection="single"', rows = GROUPS) => {
  await page.mount(`<ds-choice-list accessible-name="Food" ${attrs}>${rows}</ds-choice-list>`)
  return new DsChoiceList(page.locator('ds-choice-list'))
}

test.describe('groups', () => {
  test('a group is named by its label and holds its rows (single)', async ({ page }) => {
    await mount(page)
    const group = page.locator('ds-choice-group').first()
    await expect(group).toHaveAttribute('role', 'group')
    await expect(group).toHaveAccessibleName('Fruit')
    await expect(page.locator('ds-choice-item[value="apple"]')).toHaveAttribute('role', 'option')
  })

  test('selection="none" renders the group as a list item with a nested list', async ({ page }) => {
    await mount(page, 'selection="none"')
    const group = page.locator('ds-choice-group').first()
    await expect(group).toHaveAttribute('role', 'listitem')
    await expect(group.locator('[role="list"]')).toHaveCount(1)
    await expect(group.locator('[role="list"]')).toHaveAccessibleName('Fruit')
  })

  test('arrows wrap across the whole list and skip headings', async ({ page }) => {
    const list = await mount(page)
    await list.item('banana').focus()
    await list.press('ArrowDown')
    await list.assertFocused('carrot')
    await list.press('End')
    await list.assertFocused('leek')
    await list.press('ArrowDown')
    await list.assertFocused('top')
    await list.press('ArrowUp')
    await list.assertFocused('leek')
    await list.press('Home')
    await list.assertFocused('top')
  })

  test('typeahead finds a row in another group', async ({ page }) => {
    const list = await mount(page)
    await list.item('top').focus()
    await page.keyboard.press('l')
    await list.assertFocused('leek')
  })

  test('clicking a heading selects nothing', async ({ page }) => {
    const list = await mount(page)
    const spy = await list.el.spyOnEvent('dsChange')
    await page.locator('ds-choice-group').first().locator('[part="heading"]').click()
    expect(spy).toHaveReceivedEventTimes(0)
    await list.assertSelected()
  })

  test('multiple reports the value in DOM order across groups', async ({ page }) => {
    const list = await mount(page, 'selection="multiple"')
    await list.item('leek').click()
    await list.item('top').click()
    await list.item('banana').click()
    expect(await list.el.evaluate((el: HTMLDsChoiceListElement) => el.value)).toEqual(['top', 'banana', 'leek'])
  })

  test('a disabled group disables its rows: no select, skipped by arrows, aria-disabled', async ({ page }) => {
    const list = await mount(page)
    await page.locator('#veg').evaluate((el: HTMLDsChoiceGroupElement) => (el.disabled = true))
    await expect(list.item('carrot')).toHaveAttribute('aria-disabled', 'true')
    // eslint-disable-next-line playwright/no-force-option -- the row is disabled on purpose
    await list.item('carrot').click({ force: true })
    await list.assertSelected()
    await list.item('banana').focus()
    await list.press('ArrowDown')
    await list.assertFocused('top')
    // the consumer's own `disabled` stays untouched
    expect(await list.item('carrot').evaluate((el: HTMLDsChoiceItemElement) => el.disabled)).toBe(false)
  })

  test('a row added into a group gets its role and selection state', async ({ page }) => {
    const list = await mount(page)
    await page.locator('#veg').evaluate(el => {
      const item = document.createElement('ds-choice-item')
      item.setAttribute('value', 'kale')
      item.setAttribute('label', 'Kale')
      el.appendChild(item)
    })
    await expect(list.item('kale')).toHaveAttribute('role', 'option')
    await list.item('kale').click()
    await list.assertSelected('kale')
  })

  test('ungrouped rows beside groups behave like any other row', async ({ page }) => {
    const list = await mount(page)
    await list.item('top').click()
    await list.assertSelected('top')
    await expect(list.item('top')).toHaveAttribute('role', 'option')
  })

  test('a group without a label logs a message', async ({ page }) => {
    const messages: string[] = []
    page.on('console', msg => messages.push(msg.text()))
    await mount(
      page,
      'selection="single"',
      '<ds-choice-group><ds-choice-item value="a" label="A"></ds-choice-item></ds-choice-group>',
    )
    await expect.poll(() => messages.some(text => text.includes('label'))).toBe(true)
  })

  test('a selected row in a disabled group stays in value', async ({ page }) => {
    const list = await mount(page, 'selection="single" value="carrot"')
    await page.locator('#veg').evaluate((el: HTMLDsChoiceGroupElement) => (el.disabled = true))
    expect(await list.el.evaluate((el: HTMLDsChoiceListElement) => el.value)).toBe('carrot')
    await expect(list.item('carrot')).toHaveAttribute('aria-selected', 'true')
  })

  test('typeahead skips the rows of a disabled group', async ({ page }) => {
    const list = await mount(page)
    await page.locator('#veg').evaluate((el: HTMLDsChoiceGroupElement) => (el.disabled = true))
    await list.item('top').focus()
    await page.keyboard.press('l')
    await list.assertFocused('top')
  })

  test('none: rows of a disabled group are disabled buttons', async ({ page }) => {
    const list = await mount(page, 'selection="none"')
    await page.locator('#veg').evaluate((el: HTMLDsChoiceGroupElement) => (el.disabled = true))
    await expect(list.row('carrot')).toBeDisabled()
  })

  test('the last row of a group and the row before a group draw no divider', async ({ page }) => {
    const list = await mount(page)
    const line = (value: string) => list.row(value).evaluate((el: Element) => getComputedStyle(el, '::after').display)
    expect(await line('top')).toBe('none')
    expect(await line('banana')).toBe('none')
    expect(await line('apple')).not.toBe('none')
  })

  test('focus moves to the roving row when the group of the focused row becomes disabled', async ({ page }) => {
    const list = await mount(page)
    await list.item('carrot').focus()
    await page.locator('#veg').evaluate((el: HTMLDsChoiceGroupElement) => (el.disabled = true))
    await expect(list.item('top')).toBeFocused()
  })

  test('a row of an inner list is not disabled by a disabled group of the outer list', async ({ page }) => {
    await page.mount(`
      <ds-choice-list accessible-name="Outer" selection="single">
        <ds-choice-group label="Group" disabled>
          <ds-choice-list accessible-name="Inner" selection="single">
            <ds-choice-item value="x" label="X"></ds-choice-item>
          </ds-choice-list>
        </ds-choice-group>
      </ds-choice-list>`)
    await expect(page.locator('ds-choice-item[value="x"]')).not.toHaveAttribute('aria-disabled', 'true')
  })

  test('a nested group warns that only one level is supported', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await page.mount(`
      <ds-choice-list accessible-name="Food" selection="single">
        <ds-choice-group label="Outer">
          <ds-choice-group label="Inner">
            <ds-choice-item value="apple" label="Apple"></ds-choice-item>
          </ds-choice-group>
        </ds-choice-group>
      </ds-choice-list>`)
    await expect.poll(() => warnings.join()).toContain('one level')
  })
})
