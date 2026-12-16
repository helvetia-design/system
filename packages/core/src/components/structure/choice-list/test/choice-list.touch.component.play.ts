import { DsChoiceList, expect, test } from '@helvetia-design/playwright'

const mount = async (page: any) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.mount(`
    <ds-choice-list accessible-name="Letters" selection="single" value="a">
      <ds-choice-item value="a" label="Alpha"></ds-choice-item>
      <ds-choice-item value="b" label="Beta"></ds-choice-item>
    </ds-choice-list>
  `)
  return new DsChoiceList(page.locator('ds-choice-list'))
}

test.describe('touch', () => {
  test('rows are at least 48px high at 320px', { tag: '@touch' }, async ({ page }) => {
    const list = await mount(page)
    expect((await list.item('a').boundingBox())!.height).toBeGreaterThanOrEqual(48)
  })

  test('a tap selects a row', { tag: '@touch' }, async ({ page }) => {
    const list = await mount(page)
    const spy = await list.el.spyOnEvent('dsChange')
    await list.item('b').tap()
    await list.assertSelected('b')
    expect(spy).toHaveReceivedEventDetail('b')
  })

  test('a tap on the selected row of a single list emits nothing', { tag: '@touch' }, async ({ page }) => {
    const list = await mount(page)
    const spy = await list.el.spyOnEvent('dsChange')
    await list.item('a').tap()
    await list.assertSelected('a')
    expect(spy).toHaveReceivedEventTimes(0)
  })
})
