import {
  DsPhoneInput,
  MOVEMENT_PROPERTIES,
  expect,
  recordMotion,
  test,
  waitForMotionEnd,
} from '@helvetia-design/playwright'

test('default', async ({ page, a11y }) => {
  await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
  await a11y('ds-phone-input')
})

test('with value', async ({ page, a11y }) => {
  await page.mount(`<ds-phone-input label="Phone number" initial-country="CH" value="+41791234567"></ds-phone-input>`)
  await a11y('ds-phone-input')
})

test('with placeholder', async ({ page, a11y }) => {
  await page.mount(
    `<ds-phone-input label="Phone number" initial-country="CH" placeholder="79 501 21 22"></ds-phone-input>`,
  )
  await a11y('ds-phone-input')
})

test('restricted countries', async ({ page, a11y }) => {
  await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE,FR,IT"></ds-phone-input>`)
  await a11y('ds-phone-input')
})

test('open country picker', async ({ page, a11y }) => {
  await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
  const phone = new DsPhoneInput(page.locator('ds-phone-input'))
  await phone.open()
  // scan the settled list, not the options half-way through the fade-in
  await waitForMotionEnd(page)
  await a11y('ds-phone-input')
})

test('semantics and keyboard navigation', async ({ page }) => {
  await page.mount(
    `<ds-phone-input label="Phone number" countries="CH,DE,FR,IT" initial-country="CH"></ds-phone-input>`,
  )
  const phone = new DsPhoneInput(page.locator('ds-phone-input'))

  await expect(phone.nativeInput).toHaveAccessibleName('Phone number')
  await expect(phone.trigger).toHaveRole('button')
  await expect(phone.trigger).toHaveAccessibleName(/Phone number/)

  await phone.trigger.focus()
  await page.keyboard.press('Tab')
  await expect(phone.nativeInput).toBeFocused()

  await phone.trigger.focus()
  await phone.trigger.press('Enter')
  await expect(phone.filter).toBeFocused()
  await expect(phone.listbox).toHaveRole('listbox')
  await expect(phone.listbox).toHaveAccessibleName(/.+/)
  await expect(phone.listbox).not.toHaveAttribute('tabindex')
  await expect(phone.listbox).not.toHaveAttribute('aria-activedescendant')

  const firstOptionId = (await phone.listbox.getByRole('option').first().getAttribute('id'))!
  const lastOptionId = (await phone.listbox.getByRole('option').last().getAttribute('id'))!

  await phone.filter.press('Home')
  await expect(phone.filter).toHaveAttribute('aria-activedescendant', firstOptionId)
  await phone.filter.press('End')
  await expect(phone.filter).toHaveAttribute('aria-activedescendant', lastOptionId)
  await phone.filter.press('ArrowUp')
  await expect(phone.filter).not.toHaveAttribute('aria-activedescendant', lastOptionId)
  await phone.filter.press('ArrowDown')
  await expect(phone.filter).toHaveAttribute('aria-activedescendant', lastOptionId)

  await phone.filter.press('Tab')
  await phone.assertClosed()
  await phone.trigger.focus()
  await phone.trigger.press('Space')
  await phone.assertOpen()
  await phone.filter.press('Escape')
  await phone.assertClosed()
  await expect(phone.trigger).toBeFocused()
})

test('disabled', async ({ page, a11y }) => {
  await page.mount(
    `<ds-phone-input label="Phone number" initial-country="CH" value="+41791234567" disabled></ds-phone-input>`,
  )
  await a11y('ds-phone-input')
})

test('readonly', async ({ page, a11y }) => {
  await page.mount(
    `<ds-phone-input label="Phone number" initial-country="CH" value="+41791234567" readonly></ds-phone-input>`,
  )
  await a11y('ds-phone-input')
})

test('invalid', async ({ page, a11y }) => {
  await page.mount(
    `<ds-phone-input label="Phone number" initial-country="CH" invalid invalid-text="Please enter a phone number"></ds-phone-input>`,
  )
  await a11y('ds-phone-input')
})

test('success', async ({ page, a11y }) => {
  await page.mount(`<ds-phone-input label="Phone number" initial-country="CH" color="success"></ds-phone-input>`)
  await a11y('ds-phone-input')
})

test('warning', async ({ page, a11y }) => {
  await page.mount(`<ds-phone-input label="Phone number" initial-country="CH" color="warning"></ds-phone-input>`)
  await a11y('ds-phone-input')
})

/**
 * MOTION — under reduced motion the country picker opens instantly (motion-plan gate 4; 2.3.3)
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
    test(`${reducedMotion}: keyboard opens the picker ${animates ? 'animated' : 'instantly'}, focus in the filter`, async ({
      page,
      a11y,
    }) => {
      await page.emulateMedia({ reducedMotion })
      await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
      const phone = new DsPhoneInput(page.locator('ds-phone-input'))
      await phone.trigger.focus()

      const motion = recordMotion(page)
      await page.keyboard.press('Enter')
      await expect(phone.filter).toBeFocused()
      await expect(phone.listbox).toBeVisible()
      expect((await motion).some(p => DROPDOWN.includes(p))).toBe(animates)
      await a11y('ds-phone-input')
    })
  })
})
