import { DsPage, DsSelect, expect, getFormEntries, resetForm, test } from '@helvetia-design/playwright'
import { Locator } from '@playwright/test'

// ADR 0041 / 0046: below the touch breakpoint (< 1024 px) the options open in a bottom ds-drawer.
const OPTIONS = [
  { label: 'Switzerland', value: 'ch' },
  { label: 'Germany', value: 'de' },
  { label: 'Austria', value: 'at' },
  { label: 'France', value: 'fr' },
  { label: 'Italy', value: 'it' },
]

const mountTouch = async (page: DsPage, attrs = '') => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.mount(`<ds-select label="Country" ${attrs}></ds-select>`)
  const select = new DsSelect(page.locator('ds-select'))
  await select.el.evaluate((node, opts) => ((node as any).options = opts), OPTIONS)
  await page.waitForChanges()
  const dialog: Locator = select.el.locator('ds-drawer dialog')
  return { select, dialog }
}

const countListeners = async (page: DsPage, expression: string): Promise<number> => {
  const cdp = await page.context().newCDPSession(page)
  const { result } = await cdp.send('Runtime.evaluate', { expression })
  const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId! })
  await cdp.detach()
  return listeners.length
}

test.describe('rendering', () => {
  test('should render a closed drawer at the touch breakpoint and none on desktop', async ({ page }) => {
    const { select } = await mountTouch(page)
    await expect(select.el.locator('ds-drawer')).toHaveCount(1)
    await expect(select.el.locator('ds-drawer dialog[open]')).toHaveCount(0)

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(select.el.locator('ds-drawer')).toHaveCount(0)
    await select.open()
    await select.assertOpen()
    await expect(select.option('Germany')).toBeVisible()
  })
})

test.describe('open and close', () => {
  test('should open the options in a dialog named like the field', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    await expect(select.el.locator('ds-drawer').getByRole('dialog', { name: 'Country' })).toBeVisible()
    await expect(select.option('Germany')).toBeVisible()
  })

  test('should pick an option, emit dsChange once, close and return focus to the trigger', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    const changeSpy = await select.el.spyOnEvent('dsChange')
    await select.open()
    await select.option('Germany').click()

    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('de')
    await select.assertValue('Germany')
    await select.assertClosed()
    await expect(select.trigger).toBeFocused()
  })

  test('should close on Escape without changing the value and return focus to the trigger', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    const changeSpy = await select.el.spyOnEvent('dsChange')
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    await page.keyboard.press('Escape')

    await expect(dialog).not.toHaveAttribute('open', '')
    await select.assertClosed()
    await expect(select.trigger).toBeFocused()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should close on the drawer close button and reopen afterwards', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    await select.open()
    await select.el.locator('ds-drawer ds-close').click()
    await expect(dialog).not.toHaveAttribute('open', '')
    await select.assertClosed()

    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
  })

  test('should keep the drawer open while picking several options and close with the close button', async ({
    page,
  }) => {
    const { select, dialog } = await mountTouch(page, 'multiple')
    await select.open()
    await select.option('Germany').click()
    await select.option('Italy').click()
    await expect(dialog).toHaveAttribute('open', '')

    await select.el.locator('ds-drawer ds-close').click()
    await expect(dialog).not.toHaveAttribute('open', '')
    await select.assertValue(['Germany', 'Italy'])
  })
})

test.describe('states', () => {
  test('should not fill the highlighted option on open, only a pressed one', async ({ page }) => {
    const { select } = await mountTouch(page)
    await select.open()
    const highlighted = select.el.locator('.ss-option.ss-highlighted')
    await expect(highlighted).toHaveText('Switzerland')
    await expect(highlighted).toHaveCSS('background-color', /, 0\)$/)
    const germany = select.option('Germany')
    await germany.hover()
    await page.mouse.down()
    await expect(germany).toHaveCSS('background-color', 'rgb(229, 231, 240)')
    await page.mouse.up()
  })
})

test.describe('keyboard', () => {
  test('should move the highlight with the arrow keys and select with Enter', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    await expect(select.el.locator('ds-drawer [role="listbox"]')).toBeFocused()

    // The initial highlight lands after the open animation; wait for it so no key press is lost.
    await expect(select.el.locator('.ss-option.ss-highlighted')).toHaveText('Switzerland')
    await page.keyboard.press('ArrowDown')
    await expect(select.el.locator('.ss-option.ss-highlighted')).toHaveText('Germany')
    await page.keyboard.press('ArrowDown')
    await expect(select.el.locator('.ss-option.ss-highlighted')).toHaveText('Austria')
    await page.keyboard.press('Enter')

    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(select.trigger).toBeFocused()
    await select.assertValue('Austria')
  })

  test('should keep the keyboard closed on open and filter once the search field is used when searchable', async ({
    page,
  }) => {
    const { select } = await mountTouch(page, 'searchable')
    await select.open()
    await expect(select.el.locator('ds-drawer [role="listbox"]')).toBeFocused()
    await expect(select.searchInput).not.toBeFocused()
    await select.searchInput.focus()
    await page.keyboard.type('ger')
    await expect(select.option('Germany')).toBeVisible()
    await expect(select.option('France')).toBeHidden()
  })
})

test.describe('name and backdrop', () => {
  test('should name the dialog from the placeholder when there is no label', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await page.mount(`<ds-select placeholder="Pick a country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await select.el.evaluate((node, opts) => ((node as any).options = opts), OPTIONS)
    await page.waitForChanges()
    await select.open()
    await expect(select.el.locator('ds-drawer dialog')).toHaveAccessibleName('Pick a country')
  })

  test('should close on a backdrop tap without changing the value', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    await page.mouse.click(5, 5)
    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(select.trigger).toBeFocused()
  })
})

test.describe('breakpoint switching', () => {
  test('should close when the viewport crosses the touch breakpoint while open and keep working', async ({ page }) => {
    const { select, dialog } = await mountTouch(page)
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(select.el.locator('ds-drawer')).toHaveCount(0)
    await select.assertClosed()
    await expect(select.trigger).toBeFocused()

    await select.select('France')
    await select.assertValue('France')
  })

  test('should not add listeners to the host when switching back and forth', async ({ page }) => {
    const { select } = await mountTouch(page)
    const count = () => countListeners(page, `document.querySelector('ds-select').shadowRoot.querySelector('#popup')`)
    const before = await count()
    for (let i = 0; i < 3; i++) {
      await page.setViewportSize({ width: 1280, height: 800 })
      await expect(select.el.locator('ds-drawer')).toHaveCount(0)
      await page.setViewportSize({ width: 375, height: 700 })
      await expect(select.el.locator('ds-drawer')).toHaveCount(1)
    }
    expect(await count()).toBe(before)
  })
})

const MANY = Array.from({ length: 20 }, (_, i) => ({ label: `Option ${i + 1}`, value: `o${i + 1}` }))
const STRESS = [
  {
    label: 'A very long option label that must wrap inside a 320 px wide drawer without causing overflow',
    value: 'long',
  },
  {
    label: 'Supercalifragilisticexpialidocious-Supercalifragilisticexpialidocious-Supercalifragilistic',
    value: 'word',
  },
  { label: 'Short', value: 'short' },
]
const STRESS_LABEL = 'A very long field label that goes on and on and must wrap in the drawer title at 320 px'
const setOptions = async (select: DsSelect, page: DsPage, opts: { label: string; value: string }[]) => {
  await select.el.evaluate((node, o) => ((node as any).options = o), opts)
  await page.waitForChanges()
}
const noHorizontalOverflow = (page: DsPage) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)

test.describe('form value', () => {
  test('should never open the drawer when disabled or readonly', async ({ page }) => {
    for (const attr of ['disabled', 'readonly']) {
      const { select } = await mountTouch(page, attr)
      await select.trigger.click({ force: true })
      await select.assertDrawerClosed()
    }
  })

  test('should submit the picked value and restore the initial one on form reset', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await page.mount(`<form><ds-select name="country" label="Country" value="it"></ds-select>
      <button type="reset" data-testid="reset">Reset</button></form>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(select, page, OPTIONS)
    expect(await getFormEntries(page)).toContainEqual(['country', 'it'])

    await select.select('Germany')
    await select.assertDrawerClosed()
    expect(await getFormEntries(page)).toContainEqual(['country', 'de'])

    await resetForm(page)
    await select.assertValue('Italy')
    expect(await getFormEntries(page)).toContainEqual(['country', 'it'])
  })

  test('should submit every picked value of a multiple select while the drawer stays open', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await page.mount(`<form><ds-select name="c" label="Country" multiple></ds-select></form>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(select, page, OPTIONS)
    await select.selectMultiple(['Germany', 'Italy'])
    await select.assertDrawerOpen()
    const entries = (await getFormEntries(page)).filter(([k]) => k === 'c')
    expect(entries).toEqual([
      ['c', 'de'],
      ['c', 'it'],
    ])
  })
})

test.describe('body scroll lock', () => {
  test('should lock the page while the drawer is open and release it on every way out', async ({ page }) => {
    const locked = () => page.evaluate(() => document.documentElement.style.overflow === 'hidden')
    const { select } = await mountTouch(page)
    expect(await locked()).toBe(false)

    const closers: Array<() => Promise<void>> = [
      () => page.keyboard.press('Escape'),
      () => select.el.locator('ds-drawer ds-close').click(),
      () => page.mouse.click(5, 5),
      () => select.option('Germany').click(),
    ]
    for (const close of closers) {
      await select.open()
      await select.assertDrawerOpen()
      expect(await locked()).toBe(true)
      await close()
      await select.assertDrawerClosed()
      await expect.poll(locked).toBe(false)
    }
  })
})

test.describe('320 px and stress content', () => {
  test('should fit a 320 px viewport with long label and long unbreakable options', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.mount(`<ds-select label="${STRESS_LABEL}"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(select, page, STRESS)
    await select.open()
    await select.assertDrawerOpen()

    const dialog = await select.el.locator('ds-drawer dialog').boundingBox()
    expect(dialog!.x).toBeGreaterThanOrEqual(0)
    expect(dialog!.x + dialog!.width).toBeLessThanOrEqual(320)
    await expect(select.el.locator('ds-drawer ds-close')).toBeInViewport()
    for (const text of ['A very long option', 'Supercali']) {
      const row = select.option(text)
      await expect(row).toBeVisible()
      const box = await row.boundingBox()
      expect(box!.x + box!.width).toBeLessThanOrEqual(320)
    }
    expect(await noHorizontalOverflow(page)).toBe(true)

    await select.option('Short').click()
    await select.assertValue('Short')
  })

  test('should scroll a 20-option list inside the drawer and pick the last one', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.mount(`<ds-select label="Many"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(select, page, MANY)
    await select.open()
    await select.assertDrawerOpen()

    const dialog = await select.el.locator('ds-drawer dialog').boundingBox()
    expect(dialog!.height).toBeLessThanOrEqual(568)
    await expect(select.option('Option 20')).not.toBeInViewport()
    await select.option('Option 20').scrollIntoViewIfNeeded()
    await expect(select.option('Option 20')).toBeInViewport()
    await select.option('Option 20').click()
    await select.assertDrawerClosed()
    await select.assertValue('Option 20')
  })
})

test.describe('touch', () => {
  test('should render option rows at least 44 px high', async ({ page }) => {
    const { select } = await mountTouch(page)
    await select.open()
    await expect(select.el.locator('ds-drawer dialog')).toHaveAttribute('open', '')
    await expect(select.option('Germany')).toBeVisible()
    await expect
      .poll(async () => (await select.option('Germany').boundingBox())?.height ?? 0)
      .toBeGreaterThanOrEqual(44)
    const box = await select.option('Germany').boundingBox()
    expect(box!.height).toBeGreaterThanOrEqual(44)
    const content = await select.el.locator('.ss-content').boundingBox()
    expect(content!.width).toBeGreaterThan(300)
  })

  test('should open on tap and pick an option', { tag: '@touch' }, async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await select.el.evaluate((node, opts) => ((node as any).options = opts), OPTIONS)
    await page.waitForChanges()
    await select.trigger.tap()
    await expect(select.el.locator('ds-drawer dialog')).toHaveAttribute('open', '')
    await select.option('Italy').tap()
    await select.assertValue('Italy')
    await expect(select.trigger).toBeFocused()
  })
})

test.describe('drawer title and separator', () => {
  test('should show exactly one title, equal to the label, and follow a consumer title color', async ({ page }) => {
    const { select } = await mountTouch(page)
    await select.el.evaluate(el => ((el as HTMLElement).style.cssText = '--drawer-title-color: rgb(255, 0, 0)'))
    await select.open()
    const title = select.el.locator('ds-drawer [part="title"]')
    await expect(title).toHaveCount(1)
    await expect(title).toHaveText('Country')
    await expect(title).toHaveCSS('color', 'rgb(255, 0, 0)')
  })

  test('should draw a separator under every option but the last', async ({ page }) => {
    const { select } = await mountTouch(page)
    await select.open()
    const options = select.el.locator('.ss-option')
    await expect(options.first()).toHaveCSS('background-size', /2px$/)
    await expect(options.last()).toHaveCSS('background-image', 'none')
  })
})

test.describe('searchable drawer', () => {
  test('should keep the drawer height while the list is filtered', async ({ page }) => {
    const { select, dialog } = await mountTouch(page, 'searchable')
    await select.open()
    await expect(dialog).toHaveAttribute('open', '')
    const before = (await dialog.boundingBox())!.height

    await select.searchInput.fill('Ger')
    await expect(select.option('Germany')).toBeVisible()
    await expect(select.option('Italy')).toBeHidden()
    expect((await dialog.boundingBox())!.height).toBe(before)
  })
})
