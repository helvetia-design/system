import { DsDatepicker, DsPage, expect, getFormEntries, resetForm, test } from '@helvetia-design/playwright'

// ADR 0041 / 0046: below the touch breakpoint (< 1024 px) the calendar opens in a bottom ds-drawer.
const MARKUP = `<ds-datepicker label="Date of birth" value="2026-07-01"></ds-datepicker>`
const day = (date: DsDatepicker, d: number) =>
  date.el.locator(`.air-datepicker-cell.-day-[data-year="2026"][data-month="6"][data-date="${d}"]`)

const mountTouch = async (page: DsPage) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await page.mount(MARKUP)
  const date = new DsDatepicker(page.locator('ds-datepicker'))
  return { date, dialog: date.el.locator('ds-drawer dialog') }
}

test.describe('rendering', () => {
  test('should render a closed drawer at the touch breakpoint and none on desktop', async ({ page }) => {
    const { date } = await mountTouch(page)
    await expect(date.el.locator('ds-drawer')).toHaveCount(1)
    await expect(date.el.locator('ds-drawer dialog[open]')).toHaveCount(0)

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(date.el.locator('ds-drawer')).toHaveCount(0)
    await date.triggerButton.click()
    await expect(date.el.locator('#popup')).toHaveAttribute('aria-hidden', 'false')
  })
})

test.describe('open and close', () => {
  test('should open the calendar in a dialog named like the field', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    await date.triggerButton.click()
    await expect(dialog).toHaveAttribute('open', '')
    await expect(date.el.locator('ds-drawer').getByRole('dialog', { name: 'Date of birth' })).toBeVisible()
    await expect(day(date, 15)).toBeVisible()
  })

  test('should pick a day, emit dsChange once, close and return focus to the trigger', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    const changeSpy = await date.el.spyOnEvent('dsChange')
    await date.triggerButton.click()
    await day(date, 15).click()

    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('2026-07-15')
    await date.assertValue('15.07.2026')
    await expect(date.triggerButton).toBeFocused()
  })

  test('should close on Escape without changing the value and return focus to the trigger', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    const changeSpy = await date.el.spyOnEvent('dsChange')
    await date.triggerButton.click()
    await expect(dialog).toHaveAttribute('open', '')
    await page.keyboard.press('Escape')

    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(date.triggerButton).toHaveAttribute('aria-expanded', 'false')
    await expect(date.triggerButton).toBeFocused()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should close on the drawer close button and reopen afterwards', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    await date.triggerButton.click()
    await date.el.locator('ds-drawer ds-close').click()
    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(date.triggerButton).toHaveAttribute('aria-expanded', 'false')

    await date.triggerButton.click()
    await expect(dialog).toHaveAttribute('open', '')
  })
})

test.describe('keyboard and backdrop', () => {
  test('should move focus onto the selected day when the drawer has opened, then arrows and Enter pick', async ({
    page,
  }) => {
    const { date, dialog } = await mountTouch(page)
    await date.triggerButton.click()
    await expect(dialog).toHaveAttribute('open', '')
    await expect(day(date, 1)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(day(date, 2)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog).not.toHaveAttribute('open', '')
    await date.assertValue('02.07.2026')
  })

  test('should close on a backdrop tap without changing the value', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    await date.triggerButton.click()
    await expect(dialog).toHaveAttribute('open', '')
    await page.mouse.click(5, 5)
    await expect(dialog).not.toHaveAttribute('open', '')
    await date.assertValue('01.07.2026')
    await expect(date.triggerButton).toBeFocused()
  })
})

test.describe('breakpoint switching', () => {
  test('should close cleanly when the viewport crosses the touch breakpoint while open', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    await date.triggerButton.click()
    await expect(dialog).toHaveAttribute('open', '')

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(date.el.locator('ds-drawer')).toHaveCount(0)
    await expect(date.triggerButton).toHaveAttribute('aria-expanded', 'false')
    await expect(date.triggerButton).toBeFocused()

    await date.triggerButton.click()
    await expect(day(date, 15)).toBeVisible()
    await day(date, 15).click()
    await date.assertValue('15.07.2026')
  })
})

test.describe('touch', () => {
  test('should render day cells at least 44 px high and fill the drawer width', async ({ page }) => {
    const { date } = await mountTouch(page)
    await date.triggerButton.click()
    const box = await day(date, 15).boundingBox()
    expect(box!.height).toBeGreaterThanOrEqual(44)
    expect(box!.width).toBeGreaterThanOrEqual(40)
    const cal = await date.el.locator('.air-datepicker').boundingBox()
    expect(cal!.width).toBeGreaterThan(300)
  })

  test('should open on tap and pick a day', { tag: '@touch' }, async ({ page }) => {
    await page.mount(MARKUP)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    await date.triggerButton.tap()
    await expect(date.el.locator('ds-drawer dialog')).toHaveAttribute('open', '')
    await day(date, 20).tap()
    await date.assertValue('20.07.2026')
    await expect(date.triggerButton).toBeFocused()
  })
})

test.describe('body scroll lock', () => {
  test('should lock the page while the drawer is open and release it on every way out', async ({ page }) => {
    const locked = () => page.evaluate(() => document.documentElement.style.overflow === 'hidden')
    const { date } = await mountTouch(page)
    expect(await locked()).toBe(false)

    const closers: Array<() => Promise<void>> = [
      () => page.keyboard.press('Escape'),
      () => date.el.locator('ds-drawer ds-close').click(),
      () => page.mouse.click(5, 5),
      () => day(date, 15).click(),
    ]
    for (const close of closers) {
      await date.triggerButton.click()
      await date.assertDrawerOpen()
      expect(await locked()).toBe(true)
      await close()
      await date.assertDrawerClosed()
      await expect.poll(locked).toBe(false)
    }
  })
})

test.describe('320 px', () => {
  test('should fit the calendar and the long label in a 320 px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.mount(
      `<ds-datepicker label="A very long field label that goes on and on and must wrap in the drawer title at 320 px" value="2026-07-01"></ds-datepicker>`,
    )
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    await date.triggerButton.click()
    await date.assertDrawerOpen()

    const cal = await date.el.locator('.air-datepicker').boundingBox()
    expect(cal!.x).toBeGreaterThanOrEqual(0)
    expect(cal!.x + cal!.width).toBeLessThanOrEqual(320)
    await expect(date.el.locator('ds-drawer ds-close')).toBeInViewport()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
    expect(overflow).toBe(true)

    await day(date, 15).click()
    await date.assertValue('15.07.2026')
  })
})

test.describe('form value', () => {
  test('should submit the picked date and restore the initial one on form reset', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await page.mount(`<form><ds-datepicker name="field" label="Date" value="2026-07-01"></ds-datepicker>
      <button type="reset">Reset</button></form>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    await date.triggerButton.click()
    await day(date, 15).click()
    await date.assertDrawerClosed()
    expect(await getFormEntries(page)).toContainEqual(['field', '2026-07-15'])

    await resetForm(page)
    await date.assertValue('01.07.2026')
    expect(await getFormEntries(page)).toContainEqual(['field', '2026-07-01'])
  })
})

test.describe('month and year view', () => {
  test('should drill from days to years to months and back to a picked day inside the drawer', async ({ page }) => {
    const { date } = await mountTouch(page)
    await date.triggerButton.click()
    await date.assertDrawerOpen()

    await date.el.locator('.air-datepicker-nav--title button').click()
    await expect(date.el.locator('.air-datepicker-body--cells.-years-')).toBeVisible()
    await date.el.locator('.air-datepicker-cell.-year-[data-year="2028"]').click()
    await expect(date.el.locator('.air-datepicker-body--cells.-months-')).toBeVisible()
    await date.assertDrawerOpen() // drilling must not dismiss the drawer

    const month = date.el.locator('.air-datepicker-cell.-month-[data-month="2"]')
    // Month/year cells keep air-datepicker's 42 px (only day cells get the 44 px touch height): WCAG 2.2 AA floor is 24 px.
    expect((await month.boundingBox())!.height).toBeGreaterThanOrEqual(24)
    await month.click()
    await date.el.locator('.air-datepicker-cell.-day-[data-year="2028"][data-month="2"][data-date="15"]').click()
    await date.assertDrawerClosed()
    await date.assertValue('15.03.2028')
  })
})

test.describe('drawer title', () => {
  test('should show exactly one title, equal to the label', async ({ page }) => {
    const { date } = await mountTouch(page)
    await date.triggerButton.click()
    const title = date.el.locator('ds-drawer [part="title"]')
    await expect(title).toHaveCount(1)
    await expect(title).toHaveText('Date of birth')
  })
})
