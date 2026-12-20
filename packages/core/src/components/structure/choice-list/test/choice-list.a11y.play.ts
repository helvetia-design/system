import { DsChoiceList, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

const ROWS = `
  <ds-choice-item value="a" label="Basic cover"></ds-choice-item>
  <ds-choice-item value="b" label="Extended cover" description="Adds glass and theft"></ds-choice-item>
  <ds-choice-item value="c" label="Premium cover" disabled></ds-choice-item>
`

const GROUPS = `
  <ds-choice-item value="top" label="Ungrouped"></ds-choice-item>
  <ds-choice-group label="Fruit">
    <ds-choice-item value="apple" label="Apple"></ds-choice-item>
    <ds-choice-item value="banana" label="Banana"></ds-choice-item>
  </ds-choice-group>
  <ds-choice-group label="Vegetables" disabled>
    <ds-choice-item value="carrot" label="Carrot"></ds-choice-item>
  </ds-choice-group>
`

const FOLDS = `
  <ds-choice-group label="Fruit">
    <ds-choice-item value="apple" label="Apple"></ds-choice-item>
    <ds-choice-item value="banana" label="Banana"></ds-choice-item>
  </ds-choice-group>
  <ds-choice-group label="Vegetables">
    <ds-choice-item value="carrot" label="Carrot"></ds-choice-item>
  </ds-choice-group>
`

const list = (attrs: string, rows = ROWS) => `<ds-choice-list accessible-name="Cover" ${attrs}>${rows}</ds-choice-list>`

test.describe('axe', () => {
  const cases: Record<string, string> = {
    'none with links and buttons': list(
      '',
      `
      <ds-choice-item value="a" label="Open policy" href="#a"></ds-choice-item>
      <ds-choice-item value="b" label="Report a claim"></ds-choice-item>
      <ds-choice-item value="c" label="Disabled link" href="#c" disabled></ds-choice-item>
      <ds-choice-item value="d" label="Disabled button" disabled></ds-choice-item>
    `,
    ),
    'single, check': list('selection="single" value="b"'),
    'single, nothing selected': list('selection="single"'),
    'single, radio control': list('selection="single" indicator="control" value="b"'),
    'multiple, checkbox control': list('selection="multiple" value="a,b"'),
    'multiple, check': list('selection="multiple" indicator="check" value="a"'),
    'groups, single': list('selection="single" value="apple"', GROUPS),
    'groups, multiple': list('selection="multiple" value="apple,top"', GROUPS),
    'groups, none': list(
      '',
      GROUPS.replace('value="top" label="Ungrouped"', 'value="top" label="Ungrouped" href="#t"'),
    ),
    'collapsible, single': list('collapsible selection="single" value="apple"', FOLDS),
    'collapsible, multiple, all open': list(
      'collapsible selection="multiple" value="apple,carrot"',
      FOLDS.replace('label="Vegetables"', 'label="Vegetables" open'),
    ),
    'collapsible, none': list(
      'collapsible',
      FOLDS.replace(/ value="\w+"/g, '').replace(/label="(Apple|Banana|Carrot)"/g, 'label="$1" href="#x"'),
    ),
    'start and end slots': list(
      'selection="single" value="a"',
      `<ds-choice-item value="a" label="Car"><ds-icon slot="start" name="file"></ds-icon><ds-badge slot="end" size="xs" value="3"></ds-badge></ds-choice-item>`,
    ),
  }

  Object.entries(cases).forEach(([name, markup]) => {
    test(name, async ({ page, a11y }) => {
      await page.mount(markup)
      await a11y('ds-choice-list')
    })
  })

  ;['single', 'multiple'].forEach(selection => {
    test(`${selection} on a dark surface`, async ({ page, a11y }) => {
      await page.mount(
        `<div class="s-bg-inverted" style="--ds-surface: inverted">${list(`selection="${selection}" value="b"`)}</div>`,
      )
      await a11y('ds-choice-list')
    })
  })

  test('groups on a dark surface', async ({ page, a11y }) => {
    await page.mount(
      `<div class="s-bg-inverted" style="--ds-surface: inverted">${list('selection="single" value="apple"', GROUPS)}</div>`,
    )
    await a11y('ds-choice-list')
  })

  test('focused option', async ({ page, a11y }) => {
    await page.mount(list('selection="single" value="b"'))
    await page.locator('ds-choice-item[value="b"]').focus()
    await a11y('ds-choice-list')
  })
})

test.describe('semantics', () => {
  test('rows of a listbox render no interactive element inside the option', async ({ page }) => {
    await page.mount(list('selection="multiple" value="a"'))
    await expect(page.locator('ds-choice-item').first().locator('a, button, input')).toHaveCount(0)
  })

  test('the check marker is hidden from the accessibility tree', async ({ page }) => {
    await page.mount(list('selection="single" value="a"'))
    await expect(page.locator('ds-choice-item[value="a"] #check')).toHaveAttribute('aria-hidden', 'true')
  })

  test('the checkbox marker is hidden from the accessibility tree', async ({ page }) => {
    await page.mount(list('selection="multiple" value="a"'))
    await expect(page.locator('ds-choice-item[value="a"] #control')).toHaveAttribute('aria-hidden', 'true')
  })

  test('aria-selected follows a consumer value change on every option', async ({ page }) => {
    await page.mount(list('selection="multiple"'))
    const component = new DsChoiceList(page.locator('ds-choice-list'))
    await component.el.evaluate((el: HTMLDsChoiceListElement) => (el.value = ['a', 'b']))
    await component.assertSelected('a', 'b')
  })

  test('a selected option exposes its state through the accessibility tree', async ({ page }) => {
    await page.mount(list('selection="single" value="b"'))
    await expect(page.getByRole('option', { name: 'Extended cover', selected: true })).toHaveCount(1)
    await expect(page.getByRole('option', { selected: false })).toHaveCount(2)
    await expect(page.getByRole('listbox', { name: 'Cover' })).toHaveCount(1)
  })
})

test.describe('target size', () => {
  test('a row is at least 24 by 24 px, at the smallest size', async ({ page }) => {
    await page.mount(list('selection="single"'))
    await expectMinTargetSize(page.locator('ds-choice-item').first())
  })

  test('a link row fills the row', async ({ page }) => {
    await page.mount(list('', `<ds-choice-item value="a" label="Open policy" href="#a"></ds-choice-item>`))
    await expectMinTargetSize(page.locator('ds-choice-item [part="item"]'))
  })
})

test.describe('group semantics', () => {
  test('single: the group is a named group inside the listbox, its rows are options', async ({ page }) => {
    await page.mount(list('selection="single"', GROUPS))
    const group = page.locator('ds-choice-group').first()
    await expect(group).toHaveAttribute('role', 'group')
    await expect(group).toHaveAccessibleName('Fruit')
    await expect(page.getByRole('option')).toHaveCount(4)
  })

  test('the visible heading is not announced a second time', async ({ page }) => {
    await page.mount(list('selection="single"', GROUPS))
    await expect(page.locator('ds-choice-group').first().locator('[part="heading"]')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  test('none: the group is a list item holding a nested list named by its label', async ({ page }) => {
    await page.mount(list('', GROUPS))
    const group = page.locator('ds-choice-group').first()
    await expect(group).toHaveAttribute('role', 'listitem')
    await expect(page.getByRole('list', { name: 'Fruit' })).toHaveCount(1)
  })

  test('a disabled group announces its rows as disabled', async ({ page }) => {
    await page.mount(list('selection="single"', GROUPS))
    await expect(page.locator('ds-choice-item[value="carrot"]')).toHaveAttribute('aria-disabled', 'true')
    await expect(page.locator('ds-choice-item[value="carrot"]')).not.toHaveAttribute('tabindex', /.*/)
  })
})

test.describe('collapsible semantics', () => {
  test('collapsible on a dark surface', async ({ page, a11y }) => {
    await page.mount(
      `<div class="s-bg-inverted" style="--ds-surface: inverted">${list('collapsible selection="single" value="apple"', FOLDS)}</div>`,
    )
    await a11y('ds-choice-list')
  })

  test('the heading is a button that names the group and reports its state', async ({ page }) => {
    await page.mount(list('collapsible selection="single"', FOLDS))
    await expect(page.getByRole('button', { name: 'Fruit', expanded: true })).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Vegetables', expanded: false })).toHaveCount(1)
    await expect(page.getByRole('group', { name: 'Cover' })).toHaveCount(1)
  })

  test('a folded group exposes no options', async ({ page }) => {
    await page.mount(list('collapsible selection="single"', FOLDS))
    await expect(page.getByRole('option')).toHaveCount(2)
  })

  test('the heading button is at least 24 by 24 px', async ({ page }) => {
    await page.mount(list('collapsible selection="single"', FOLDS))
    await expectMinTargetSize(page.locator('ds-choice-group #toggle').first())
  })

  test('the focused heading passes axe', async ({ page, a11y }) => {
    await page.mount(list('collapsible selection="single"', FOLDS))
    await page.locator('ds-choice-group #toggle').first().focus()
    await a11y('ds-choice-list')
  })
})
