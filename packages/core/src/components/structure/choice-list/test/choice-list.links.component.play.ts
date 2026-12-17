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

  test('Tab reaches every enabled row, with no roving', async ({ page }) => {
    const list = await mount(page)
    await page.keyboard.press('Tab')
    await expect(list.row('a')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(list.row('b')).toBeFocused()
  })

  test('disabled rows are not focusable: link has aria-disabled and no href, button is disabled', async ({ page }) => {
    const list = await mount(page)
    await expect(list.row('c')).toHaveAttribute('aria-disabled', 'true')
    await expect(list.row('c')).toHaveAttribute('role', 'link')
    await expect(list.row('c')).not.toHaveAttribute('href')
    await expect(list.row('d')).toHaveAttribute('aria-disabled', 'true')
    await expect(list.row('d')).toBeDisabled()
    await expect(list.row('c')).not.toHaveAttribute('tabindex')
    await list.row('a').focus()
    await page.keyboard.press('Tab')
    await expect(list.row('b')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(list.row('c')).not.toBeFocused()
    await expect(list.row('d')).not.toBeFocused()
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

  test('a disabled button row and a disabled link row never reach a click listener', async ({ page }) => {
    const list = await mount(page)
    await list.el.evaluate(el => {
      ;(window as any).__clicks = 0
      el.addEventListener('click', () => (window as any).__clicks++)
    })
    for (const value of ['c', 'd']) {
      const box = (await list.item(value).boundingBox())!
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await list.row(value).focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
    }
    expect(await page.evaluate(() => (window as any).__clicks)).toBe(0)
  })

  test('an enabled button row reaches a click listener', async ({ page }) => {
    const list = await mount(page)
    await list.el.evaluate(el => {
      ;(window as any).__clicks = 0
      el.addEventListener('click', () => (window as any).__clicks++)
    })
    await list.row('b').click()
    expect(await page.evaluate(() => (window as any).__clicks)).toBe(1)
  })
})
