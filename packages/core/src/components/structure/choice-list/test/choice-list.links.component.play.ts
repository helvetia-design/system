import { DsChoiceList, expect, test } from '@helvetia-design/playwright'

const mount = async (page: any, attrs = 'selection="none"') => {
  await page.mount(`
    <ds-choice-list accessible-name="Links" ${attrs}>
      <ds-choice-item value="a" label="Link" href="#target"></ds-choice-item>
      <ds-choice-item value="b" label="Button"></ds-choice-item>
      <ds-choice-item value="c" label="Disabled link" href="#x" disabled></ds-choice-item>
      <ds-choice-item value="d" label="Disabled button" disabled></ds-choice-item>
    </ds-choice-list>
  `)
  return new DsChoiceList(page.locator('ds-choice-list'))
}

test.describe('links', () => {
  test('a row with href renders a link, a row without renders a button', async ({ page }) => {
    const list = await mount(page)
    await expect(list.row('a')).toHaveJSProperty('tagName', 'A')
    await expect(list.row('a')).toHaveAttribute('href', '#target')
    await expect(list.row('b')).toHaveJSProperty('tagName', 'BUTTON')
  })

  test('Tab reaches every row, with no roving', async ({ page }) => {
    const list = await mount(page)
    await page.keyboard.press('Tab')
    await expect(list.row('a')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(list.row('b')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(list.row('c')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(list.row('d')).toBeFocused()
  })

  test('disabled rows stay focusable with aria-disabled and no href', async ({ page }) => {
    const list = await mount(page)
    await expect(list.row('c')).toHaveAttribute('aria-disabled', 'true')
    await expect(list.row('c')).toHaveAttribute('role', 'link')
    await expect(list.row('c')).not.toHaveAttribute('href')
    await expect(list.row('d')).toHaveAttribute('aria-disabled', 'true')
    await expect(list.row('d')).not.toHaveAttribute('disabled')
  })

  test('arrow keys do nothing in none mode', async ({ page }) => {
    const list = await mount(page)
    await list.row('a').focus()
    await page.keyboard.press('ArrowDown')
    await expect(list.row('a')).toBeFocused()
  })

  test('href with a listbox renders no link and warns', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    const list = await mount(page, 'selection="single"')
    await expect(list.el.locator('a')).toHaveCount(0)
    expect(warnings.some(text => text.includes('href'))).toBe(true)
  })

  test('warns when a focusable element is slotted into a listbox row', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await page.mount(`
      <ds-choice-list accessible-name="x" selection="single">
        <ds-choice-item value="a" label="A"><button slot="end">x</button></ds-choice-item>
      </ds-choice-list>
    `)
    await expect(page.locator('ds-choice-item')).toHaveAttribute('role', 'option')
    expect(warnings.some(text => text.includes('focusable'))).toBe(true)
  })
})
