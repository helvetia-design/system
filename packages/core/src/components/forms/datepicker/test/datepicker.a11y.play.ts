import {
  DsDatepicker,
  MOVEMENT_PROPERTIES,
  expect,
  recordMotion,
  test,
  waitForMotionEnd,
} from '@helvetia-design/playwright'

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
