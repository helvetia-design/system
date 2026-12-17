import { DsChoiceList, expect, test } from '@helvetia-design/playwright'

const ROWS = `
  <ds-choice-item value="a" label="Alpha"></ds-choice-item>
  <ds-choice-item value="b" label="Beta" description="Second row"></ds-choice-item>
  <ds-choice-item value="c" label="Gamma"></ds-choice-item>
`
const mount = async (page: any, attrs = '', rows = ROWS) => {
  await page.mount(`<ds-choice-list accessible-name="Letters" ${attrs}>${rows}</ds-choice-list>`)
  return new DsChoiceList(page.locator('ds-choice-list'))
}

test.describe('rendering', () => {
  test('rows are rounded', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    const radius = await list.row('a').evaluate((el: Element) => getComputedStyle(el).borderTopLeftRadius)
    expect(radius).not.toBe('0px')
  })

  test('labels are regular weight, like a select option', async ({ page }) => {
    const list = await mount(page, 'selection="single" value="a"')
    for (const key of ['a', 'b']) {
      const weight = await list
        .row(key)
        .evaluate((el: Element) => getComputedStyle(el.querySelector('#label')!).fontWeight)
      expect(weight).toBe('400')
    }
  })

  test('renders with defaults as a plain list of buttons', async ({ page }) => {
    const list = await mount(page)
    await expect(list.el).toHaveAttribute('role', 'list')
    await expect(list.item('a')).toHaveAttribute('role', 'listitem')
    await expect(list.row('a')).toHaveJSProperty('tagName', 'BUTTON')
    await expect(list.el).not.toHaveAttribute('aria-multiselectable')
  })

  test('single renders a listbox of options with aria-selected on every row', async ({ page }) => {
    const list = await mount(page, 'selection="single" value="b"')
    await expect(list.el).toHaveAttribute('role', 'listbox')
    await expect(list.el).toHaveAttribute('aria-label', 'Letters')
    await expect(list.item('a')).toHaveAttribute('role', 'option')
    await list.assertSelected('b')
  })

  test('multiple adds aria-multiselectable', async ({ page }) => {
    const list = await mount(page, 'selection="multiple" value="a,c"')
    await expect(list.el).toHaveAttribute('aria-multiselectable', 'true')
    await list.assertSelected('a', 'c')
  })

  test('names the option from its content: label and description, no aria-label override', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    await expect(list.item('b')).not.toHaveAttribute('aria-label')
    await expect(list.item('b')).not.toHaveAttribute('aria-description')
    await expect(page.getByRole('option', { name: 'Beta Second row' })).toHaveCount(1)
    await expect(page.getByRole('option', { name: 'Alpha', exact: true })).toHaveCount(1)
  })

  test('renders a check at the end for single', async ({ page }) => {
    const single = await mount(page, 'selection="single"')
    await expect(single.item('a').locator('#check')).toHaveCount(1)
    await expect(single.item('a').locator('#control')).toHaveCount(0)
  })

  test('renders a checkbox at the start for multiple', async ({ page }) => {
    const multiple = await mount(page, 'selection="multiple"')
    await expect(multiple.item('a').locator('#control.is-checkbox')).toHaveCount(1)
    await expect(multiple.item('a').locator('#check')).toHaveCount(0)
  })

  test('indicator="control" renders a radio for single', async ({ page }) => {
    const list = await mount(page, 'selection="single" indicator="control"')
    await expect(list.item('a').locator('#control.is-radio')).toHaveCount(1)
  })

  test('indicator="none" with a listbox falls back to the default marker and warns', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    const list = await mount(page, 'selection="single" indicator="none"')
    await expect(list.item('a').locator('#check')).toHaveCount(1)
    expect(warnings.some(text => text.includes('indicator="none"'))).toBe(true)
  })

  test('warns when a listbox has no accessible name', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await page.mount(`<ds-choice-list selection="single">${ROWS}</ds-choice-list>`)
    await expect(page.locator('ds-choice-list')).toHaveAttribute('role', 'listbox')
    expect(warnings.some(text => text.includes('accessibleName'))).toBe(true)
  })

  test('switches roles when selection changes at runtime', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    await list.el.evaluate((el: HTMLDsChoiceListElement) => (el.selection = 'none'))
    await expect(list.el).toHaveAttribute('role', 'list')
    await expect(list.item('a')).toHaveAttribute('role', 'listitem')
    await expect(list.item('a')).not.toHaveAttribute('aria-selected')
  })

  test('dividers=false removes the separator line', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    const after = (value: string) => list.row(value).evaluate(el => getComputedStyle(el, '::after').height)
    expect(await after('a')).not.toBe('0px')
    await list.el.evaluate((el: HTMLDsChoiceListElement) => (el.dividers = false))
    await expect.poll(() => after('a')).toBe('0px')
  })

  test('renders no heading element in a row', async ({ page }) => {
    const list = await mount(page, 'selection="single"')
    await expect(list.el.locator('h1,h2,h3,h4,h5,h6')).toHaveCount(0)
  })

  test('selection none renders no indicator', async ({ page }) => {
    const list = await mount(page)
    await expect(list.el.locator('[part="indicator"]')).toHaveCount(0)
  })

  test('switches none to single and single to multiple at runtime', async ({ page }) => {
    const list = await mount(page)
    await list.el.evaluate((el: HTMLDsChoiceListElement) => (el.selection = 'single'))
    await expect(list.el).toHaveAttribute('role', 'listbox')
    await expect(list.item('a')).toHaveAttribute('role', 'option')
    await list.assertSelected()
    await list.el.evaluate((el: HTMLDsChoiceListElement) => (el.selection = 'multiple'))
    await expect(list.el).toHaveAttribute('aria-multiselectable', 'true')
  })

  test('a list on a dark surface without inverted looks like one with inverted', async ({ page }) => {
    await page.mount(`
      <div class="s-bg-inverted" style="--ds-surface: inverted">
        <ds-choice-list id="plain" accessible-name="Plain" selection="single" value="a">${ROWS}</ds-choice-list>
        <ds-choice-list id="explicit" accessible-name="Explicit" selection="single" value="a" inverted>${ROWS}</ds-choice-list>
      </div>
    `)
    const look = (id: string) =>
      page.locator(`#${id} ds-choice-item[value="a"] [part="item"]`).evaluate(el => {
        const style = getComputedStyle(el)
        return [style.color, style.backgroundColor]
      })
    expect(await look('plain')).toEqual(await look('explicit'))
  })
})
