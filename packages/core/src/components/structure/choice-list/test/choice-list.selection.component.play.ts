import { DsChoiceList, expect, test } from '@helvetia-design/playwright'

const ROWS = `
  <ds-choice-item value="a" label="Alpha"></ds-choice-item>
  <ds-choice-item value="b" label="Beta"></ds-choice-item>
  <ds-choice-item value="c" label="Gamma" disabled></ds-choice-item>
`
const mount = async (page: any, attrs: string) => {
  await page.mount(`<ds-choice-list accessible-name="Letters" ${attrs}>${ROWS}</ds-choice-list>`)
  return new DsChoiceList(page.locator('ds-choice-list'))
}

test.describe('single', () => {
  test('click selects, updates value and emits the bare value', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    const spy = await list.el.spyOnEvent('dsChange')
    await list.item('b').click()
    await list.assertSelected('b')
    await expect(list.el).toHaveAttribute('value', 'b')
    expect(spy).toHaveReceivedEventTimes(1)
    expect(spy).toHaveReceivedEventDetail('b')
    expect(await list.el.evaluate((el: HTMLDsChoiceListElement) => el.value)).toBe('b')
  })

  test('a second click on the selected row emits nothing', async ({ page }) => {
    const list = await mount(page, 'selection="single" value="a"')
    const spy = await list.el.spyOnEvent('dsChange')
    await list.item('a').click()
    await list.assertSelected('a')
    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('an array value in single keeps the first entry', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    await list.el.evaluate((el: HTMLDsChoiceListElement) => (el.value = ['b', 'a']))
    await list.assertSelected('b')
  })

  test('a value that matches no row selects nothing', async ({ page }) => {
    const list = await mount(page, 'selection="single" value="zzz"')
    await list.assertSelected()
  })
})

test.describe('multiple', () => {
  test('click toggles and the value follows DOM order', async ({ page }) => {
    const list = await mount(page, 'selection="multiple"')
    const spy = await list.el.spyOnEvent('dsChange')
    await list.item('b').click()
    await list.item('a').click()
    await list.assertSelected('a', 'b')
    expect(spy).toHaveReceivedEventDetail(['a', 'b'])
    await list.item('a').click()
    await list.assertSelected('b')
    expect(spy).toHaveReceivedEventDetail(['b'])
  })

  test('a comma-separated string value selects each entry', async ({ page }) => {
    const list = await mount(page, 'selection="multiple" value="a, b"')
    await list.assertSelected('a', 'b')
  })
})

test.describe('consumer value', () => {
  test('setting value updates aria-selected without emitting', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    const spy = await list.el.spyOnEvent('dsChange')
    await list.el.evaluate((el: HTMLDsChoiceListElement) => (el.value = 'b'))
    await list.assertSelected('b')
    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('a disabled row cannot be selected or focused', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    const spy = await list.el.spyOnEvent('dsChange')
    await expect(list.item('c')).toHaveAttribute('aria-disabled', 'true')
    const box = (await list.item('c').boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await list.assertSelected()
    expect(spy).toHaveReceivedEventTimes(0)
    await expect(list.item('c')).not.toBeFocused()
    await expect(list.item('c')).not.toHaveAttribute('tabindex')
  })
})

test.describe('disabled and none', () => {
  test('a click on a disabled row in multiple selects nothing', async ({ page }) => {
    const list = await mount(page, 'selection="multiple"')
    const spy = await list.el.spyOnEvent('dsChange')
    const box = (await list.item('c').boundingBox())!
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await list.assertSelected()
    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('a click on a row in none mode emits no dsChange', async ({ page }) => {
    const list = await mount(page, 'selection="none"')
    const spy = await list.el.spyOnEvent('dsChange')
    await list.item('a').click()
    expect(spy).toHaveReceivedEventTimes(0)
  })
})
