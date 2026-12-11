import {
  DsDatepicker,
  DsPage,
  MOVEMENT_PROPERTIES,
  expect,
  expectMinTargetSize,
  recordMotion,
  test,
  waitForMotionEnd,
} from '@helvetia-design/playwright'
import type { Locator } from '@playwright/test'

test('basic', async ({ page, a11y }) => {
  await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
  await a11y('ds-datepicker')
})

test('with value', async ({ page, a11y }) => {
  await page.mount(`<ds-datepicker label="Date of birth" value="2026-07-13"></ds-datepicker>`)
  await a11y('ds-datepicker')
})

test('disabled', async ({ page, a11y }) => {
  await page.mount(`<ds-datepicker label="Date of birth" disabled></ds-datepicker>`)
  await a11y('ds-datepicker')
})

test('invalid', async ({ page, a11y }) => {
  await page.mount(
    `<ds-datepicker label="Date of birth" invalid invalid-text="Please enter a valid date"></ds-datepicker>`,
  )
  await a11y('ds-datepicker')
})

test('inline', async ({ page, a11y }) => {
  await page.mount(`<ds-datepicker label="Date of birth" inline></ds-datepicker>`)
  await page.locator('.air-datepicker-cell.-day-:not(.-other-month-)').first().waitFor({ state: 'visible' })
  await a11y('ds-datepicker')
})

test('with picker open', async ({ page, a11y }) => {
  await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
  const date = new DsDatepicker(page.locator('ds-datepicker'))
  await date.triggerButton.click()
  await page.locator('.air-datepicker-cell.-day-:not(.-other-month-)').first().waitFor({ state: 'visible' })
  // scan the settled calendar, not the cells half-way through the fade-in
  await waitForMotionEnd(page)
  await a11y('ds-datepicker')
})

/**
 * MOTION — under reduced motion the calendar opens instantly (motion-plan gate 4; 2.3.3)
 * ─────────────────────────────────────────────────────
 */

test.describe('motion', () => {
  // dropdown motion: scale/slide and the fade — all of it is off under reduce, only colour may transition
  const DROPDOWN = [...MOVEMENT_PROPERTIES, 'opacity']
  const MOTION_CASES = [
    { reducedMotion: 'reduce', animates: false },
    { reducedMotion: 'no-preference', animates: true },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, animates }) => {
    test(`${reducedMotion}: keyboard opens the calendar ${animates ? 'animated' : 'instantly'}`, async ({
      page,
      a11y,
    }) => {
      await page.emulateMedia({ reducedMotion })
      await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
      const date = new DsDatepicker(page.locator('ds-datepicker'))
      await date.triggerButton.focus()

      const motion = recordMotion(page)
      await page.keyboard.press('Enter')
      await expect(page.locator('.air-datepicker-cell.-day-:not(.-other-month-)').first()).toBeVisible()
      expect((await motion).some(p => DROPDOWN.includes(p))).toBe(animates)
      await a11y('ds-datepicker')
    })
  })
})

/**
 * TOUCH DRAWER — below 1024 px the calendar opens in a bottom ds-drawer (ADR 0041 / 0046)
 * ─────────────────────────────────────────────────────
 */
test.describe('touch drawer', () => {
  const mountTouch = async (page: DsPage) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    return { date, dialog: date.el.locator('ds-drawer dialog') }
  }
  const open = async (date: DsDatepicker, dialog: Locator) => {
    await date.triggerButton.click()
    await expect(dialog).toHaveAttribute('open', '')
    await date.el.locator('.air-datepicker-cell.-day-:not(.-other-month-)').first().waitFor({ state: 'visible' })
  }

  test('open drawer has no axe violations', async ({ page, a11y }) => {
    const { date, dialog } = await mountTouch(page)
    await open(date, dialog)
    await waitForMotionEnd(page)
    await a11y('ds-datepicker')
  })

  test('dialog is named by the field label', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    await open(date, dialog)
    await expect(dialog).toHaveAccessibleName('Date of birth')
  })

  test('Tab never reaches the page behind the open drawer', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    await page.evaluate(() => {
      document.body.insertAdjacentHTML('afterbegin', '<button id="before">before</button>')
      document.body.insertAdjacentHTML('beforeend', '<button id="after">after</button>')
    })
    await date.triggerButton.click()
    await expect(dialog).toHaveAttribute('open', '')
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab')
      await expect(page.locator('#before')).not.toBeFocused()
      await expect(page.locator('#after')).not.toBeFocused()
    }
  })

  test('Escape closes the drawer and returns focus to the trigger', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    await open(date, dialog)
    await page.keyboard.press('Escape')
    await expect(dialog).not.toHaveAttribute('open', '')
    await expect(date.triggerButton).toBeFocused()
  })

  test('day cells and the close button are large enough to tap', async ({ page }) => {
    const { date, dialog } = await mountTouch(page)
    await open(date, dialog)
    await waitForMotionEnd(page)
    await expectMinTargetSize(date.el.locator('.air-datepicker-cell.-day-:not(.-other-month-)').first(), 44)
    await expectMinTargetSize(date.el.locator('ds-drawer ds-close'), 24)
  })
})
