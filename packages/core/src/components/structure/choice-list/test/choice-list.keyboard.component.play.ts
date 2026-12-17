import { DsChoiceList, expect, test } from '@helvetia-design/playwright'

const ROWS = `
  <ds-choice-item value="a" label="Alpha"></ds-choice-item>
  <ds-choice-item value="b" label="Beta" disabled></ds-choice-item>
  <ds-choice-item value="c" label="Gamma"></ds-choice-item>
`
const mount = async (page: any, attrs: string) => {
  await page.mount(`
    <button id="before">Before</button>
    <ds-choice-list accessible-name="Letters" ${attrs}>${ROWS}</ds-choice-list>
    <button id="after">After</button>
  `)
  return new DsChoiceList(page.locator('ds-choice-list'))
}

test.describe('keyboard', () => {
  test('is one tab stop: Tab enters on the first row, the next Tab leaves', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    await page.locator('#before').focus()
    await page.keyboard.press('Tab')
    await list.assertFocused('a')
    await page.keyboard.press('Tab')
    await expect(page.locator('#after')).toBeFocused()
  })

  test('Tab enters on the selected row and the tab stop follows value', async ({ page }) => {
    const list = await mount(page, 'selection="single" value="c"')
    await page.locator('#before').focus()
    await page.keyboard.press('Tab')
    await list.assertFocused('c')
    await list.el.evaluate((el: HTMLDsChoiceListElement) => (el.value = 'a'))
    await expect(list.item('a')).toHaveAttribute('tabindex', '0')
    await expect(list.item('c')).toHaveAttribute('tabindex', '-1')
  })

  test('arrows wrap, Home and End move focus only, and skip disabled rows', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    const spy = await list.el.spyOnEvent('dsChange')
    await list.item('a').focus()
    await list.press('ArrowDown')
    await list.assertFocused('c')
    await list.press('ArrowDown')
    await list.assertFocused('a')
    await list.press('ArrowUp')
    await list.assertFocused('c')
    await list.press('Home')
    await list.assertFocused('a')
    await list.press('End')
    await list.assertFocused('c')
    await list.assertSelected()
    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('typing a letter moves focus to the next row that starts with it, without selecting', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    const spy = await list.el.spyOnEvent('dsChange')
    await list.item('a').focus()
    await page.keyboard.press('g')
    await list.assertFocused('c')
    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('Space and Enter select in single and do not scroll the page', async ({ page }) => {
    await page.mount(`
      <ds-choice-list accessible-name="Letters" selection="single">${ROWS}</ds-choice-list>
      <div style="height: 3000px"></div>
    `)
    const list = new DsChoiceList(page.locator('ds-choice-list'))
    await list.item('c').focus()
    await list.press('Space')
    await list.assertSelected('c')
    await list.item('a').focus()
    await list.press('Enter')
    await list.assertSelected('a')
    await list.item('a').focus()
    await list.press('Space')
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('Space and Enter toggle in multiple', async ({ page }) => {
    const list = await mount(page, 'selection="multiple"')
    await list.item('a').focus()
    await list.press('Space')
    await list.press('ArrowDown')
    await list.press('Enter')
    await list.assertSelected('a', 'c')
    await list.press('Enter')
    await list.assertSelected('a')
  })

  test('a disabled row takes no focus and Space selects nothing', async ({ page }) => {
    const list = await mount(page, 'selection="multiple"')
    await list.item('b').focus()
    await expect(list.item('b')).not.toBeFocused()
    await page.keyboard.press('Space')
    await list.assertSelected()
  })

  test('Escape is not handled by the list', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    await list.item('a').focus()
    const prevented = await page.evaluate(
      () =>
        new Promise<boolean>(resolve => {
          document.addEventListener('keydown', ev => resolve(ev.defaultPrevented), { once: true })
          document.activeElement?.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true }),
          )
        }),
    )
    expect(prevented).toBe(false)
  })

  test('in multiple, Tab enters on the first selected row', async ({ page }) => {
    const list = await mount(page, 'selection="multiple" value="c"')
    await page.locator('#before').focus()
    await page.keyboard.press('Tab')
    await list.assertFocused('c')
  })

  test('a consumer value change moves the tab stop after the user moved focus', async ({ page }) => {
    await page.mount(`
      <ds-choice-list accessible-name="Letters" selection="single" value="a">
        <ds-choice-item value="a" label="Alpha"></ds-choice-item>
        <ds-choice-item value="b" label="Beta"></ds-choice-item>
        <ds-choice-item value="c" label="Gamma"></ds-choice-item>
      </ds-choice-list>
    `)
    const list = new DsChoiceList(page.locator('ds-choice-list'))
    await list.item('a').focus()
    await list.press('End')
    await expect(list.item('c')).toHaveAttribute('tabindex', '0')
    await list.el.evaluate((el: HTMLDsChoiceListElement) => (el.value = 'b'))
    await expect(list.item('b')).toHaveAttribute('tabindex', '0')
    await expect(list.item('c')).toHaveAttribute('tabindex', '-1')
  })
})
