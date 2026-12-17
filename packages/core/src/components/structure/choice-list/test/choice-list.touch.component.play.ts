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
  test('a pressed row is filled, a focused row is not', async ({ page }) => {
    const list = await mount(page)
    const bg = (id: string) => list.row(id).evaluate((el: Element) => getComputedStyle(el).backgroundColor)
    await list.item('b').focus()
    expect(await bg('b')).toMatch(/, 0\)$/)
    await list.item('b').hover()
    await page.mouse.down()
    await expect.poll(() => bg('b')).toBe('rgb(229, 231, 240)')
    await page.mouse.up()
  })

  test('rows are 40px high on desktop and 48px below it', async ({ page }) => {
    const list = await mount(page)
    const height = async () => Math.round((await list.item('a').boundingBox())!.height)
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect.poll(height).toBe(40)
    await page.setViewportSize({ width: 800, height: 800 })
    await expect.poll(height).toBe(48)
  })

  test('rows are at least 44px high at 320px', { tag: '@touch' }, async ({ page }) => {
    const list = await mount(page)
    expect((await list.item('a').boundingBox())!.height).toBeGreaterThanOrEqual(44)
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

  test('a tap follows the link and presses the button in none mode', { tag: '@touch' }, async ({ page }) => {
    await page.mount(`
      <ds-choice-list accessible-name="Links">
        <ds-choice-item value="a" label="Link" href="#target"></ds-choice-item>
        <ds-choice-item value="b" label="Button"></ds-choice-item>
      </ds-choice-list>
    `)
    const list = new DsChoiceList(page.locator('ds-choice-list'))
    await list.el.evaluate(el => {
      ;(window as any).__clicks = 0
      el.addEventListener('click', () => (window as any).__clicks++)
    })
    await list.row('b').tap()
    expect(await page.evaluate(() => (window as any).__clicks)).toBe(1)
    await list.row('a').tap()
    expect(await page.evaluate(() => location.hash)).toBe('#target')
  })

  test('a tap toggles a row in multiple', { tag: '@touch' }, async ({ page }) => {
    await page.mount(`
      <ds-choice-list accessible-name="Letters" selection="multiple">
        <ds-choice-item value="a" label="Alpha"></ds-choice-item>
        <ds-choice-item value="b" label="Beta"></ds-choice-item>
      </ds-choice-list>
    `)
    const list = new DsChoiceList(page.locator('ds-choice-list'))
    await list.item('a').tap()
    await list.item('b').tap()
    await list.item('a').tap()
    await list.assertSelected('b')
  })

  test('a tap selects a row inside a group', { tag: '@touch' }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await page.mount(`
      <ds-choice-list accessible-name="Letters" selection="single">
        <ds-choice-group label="Group"><ds-choice-item value="a" label="Alpha"></ds-choice-item></ds-choice-group>
      </ds-choice-list>
    `)
    const list = new DsChoiceList(page.locator('ds-choice-list'))
    await list.item('a').tap()
    await list.assertSelected('a')
  })

  const collapsible = `
    <ds-choice-list accessible-name="Letters" collapsible selection="single">
      <ds-choice-group label="One" id="one"><ds-choice-item value="a" label="Alpha"></ds-choice-item></ds-choice-group>
      <ds-choice-group label="Two" id="two"><ds-choice-item value="b" label="Beta"></ds-choice-item></ds-choice-group>
    </ds-choice-list>
  `

  test('a tap on a group heading toggles it', { tag: '@touch' }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await page.mount(collapsible)
    const heading = page.locator('#two').locator('#toggle')
    await heading.tap()
    await expect(heading).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('ds-choice-item[value="b"]')).toBeVisible()
  })

  test('group headings are 48px high below desktop and full width', async ({ page }) => {
    await page.mount(collapsible)
    const box = async () => (await page.locator('#one').locator('#toggle').boundingBox())!
    await page.setViewportSize({ width: 800, height: 800 })
    await expect.poll(async () => Math.round((await box()).height)).toBe(48)
    expect(Math.round((await box()).width)).toBe(Math.round((await page.locator('#one').boundingBox())!.width))
  })
})
