import {
  DsPage,
  DsCounter,
  DsPhoneInput,
  expect,
  getFormEntries,
  isFormValid,
  mountInForm,
  resetForm,
  test,
} from '@helvetia-design/playwright'

test.describe('value assigned after load', () => {
  test('should render a value that is assigned after the component has loaded', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.assertNationalNumber('')

    await phone.el.evaluate((el: HTMLDsPhoneInputElement) => {
      el.value = '+41791234567'
    })
    await page.waitForChanges()

    await phone.assertNationalNumber('79 123 45 67')
  })

  test('should render a value that is re-assigned to the same number after the component has loaded', async ({
    page,
  }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.el.evaluate((el: HTMLDsPhoneInputElement) => {
      el.value = '+41791234567'
      el.value = '+41791234567'
    })
    await page.waitForChanges()

    await phone.assertNationalNumber('79 123 45 67')
  })
})

test.describe('component', () => {
  test('should fire dsInput with E.164 payload on fill', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const inputSpy = await phone.el.spyOnEvent('dsInput')

    await phone.fill('791234567')

    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail({
      value: '+41791234567',
      country: 'CH',
      nationalNumber: '791234567',
    })
    await phone.assertNationalNumber('79 123 45 67')
  })

  test('should update the E.164 payload on every typed digit', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const inputSpy = await phone.el.spyOnEvent('dsInput')

    await phone.type('7912')
    await phone.assertNationalNumber('79 12')
    await phone.type('34567')

    await expect(inputSpy).toHaveReceivedEventTimes(9)
    await expect(inputSpy).toHaveReceivedEventDetail({
      value: '+41791234567',
      country: 'CH',
      nationalNumber: '791234567',
    })
    await phone.assertNationalNumber('79 123 45 67')
  })

  test('should remove the Swiss national prefix on blur', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const changeSpy = await phone.el.spyOnEvent('dsChange')

    await phone.fill('0791234567')
    await phone.assertNationalNumber('079 123 45 67')
    await phone.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail({
      value: '+41791234567',
      country: 'CH',
      nationalNumber: '791234567',
    })
    await phone.assertNationalNumber('79 123 45 67')
    await phone.assertValue('+41791234567')
  })

  test('should derive a country-specific placeholder and allow an override', async ({ page }) => {
    await page.mount(`
      <ds-phone-input data-testid="derived" label="Phone number" initial-country="CH"></ds-phone-input>
      <ds-phone-input data-testid="custom" label="Phone number" initial-country="CH" placeholder="Custom"></ds-phone-input>
    `)
    const derived = new DsPhoneInput(page.getByTestId('derived'))
    const custom = new DsPhoneInput(page.getByTestId('custom'))

    await expect(derived.nativeInput).toHaveAttribute('placeholder', '78 123 45 67')
    await expect(custom.nativeInput).toHaveAttribute('placeholder', 'Custom')

    await derived.selectCountry('DE')
    await expect(derived.nativeInput).toHaveAttribute('placeholder', '1512 3456789')
  })

  test('should fire dsFocus on focus and dsBlur on blur', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const focusSpy = await phone.el.spyOnEvent('dsFocus')
    const blurSpy = await phone.el.spyOnEvent('dsBlur')

    await phone.nativeInput.focus()
    await expect(focusSpy).toHaveReceivedEventTimes(1)

    await phone.blur()
    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })

  test('should not fire dsChange on blur without a change', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH" value="+41791234567"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const changeSpy = await phone.el.spyOnEvent('dsChange')

    await phone.nativeInput.focus()
    await phone.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not fire dsChange on blur of a readonly input', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH" readonly></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const changeSpy = await phone.el.spyOnEvent('dsChange')

    await phone.nativeInput.focus()
    await phone.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not fire dsChange on blur after a programmatic value set while focused', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const changeSpy = await phone.el.spyOnEvent('dsChange')

    await phone.nativeInput.focus()
    await phone.el.evaluate((el: HTMLDsPhoneInputElement) => {
      el.value = '+41791234567'
    })
    await page.waitForChanges()
    await phone.blur()

    await phone.assertNationalNumber('79 123 45 67')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should fire dsChange once on blur after typing', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const changeSpy = await phone.el.spyOnEvent('dsChange')

    await phone.fill('791234567')
    await phone.blur()
    await phone.nativeInput.focus()
    await phone.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
  })
})

test.describe('country picker', () => {
  test('should list only the new countries after countries changes at runtime', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE,FR" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.open()
    await expect(phone.option('FR')).toBeVisible()
    await page.keyboard.press('Escape')

    await phone.el.evaluate((el: HTMLDsPhoneInputElement) => (el.countries = 'CH,DE'))
    await page.waitForChanges()
    await phone.open()

    await expect(phone.el.locator('[role="option"]')).toHaveCount(2)
    await expect(phone.option('FR')).toHaveCount(0)
  })

  test('should translate and re-sort the country list after a language change', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const names = phone.el.locator('[role="option"] .option-name')

    await page.evaluate(() => ((window as any).DesignSystem.config.language = 'en'))
    await page.waitForChanges()
    await phone.open()
    await expect(phone.option('DE').locator('.option-name')).toHaveText('Germany')
    await page.keyboard.press('Escape')

    await page.evaluate(() => ((window as any).DesignSystem.config.language = 'de'))
    await page.waitForChanges()
    await phone.open()
    await expect(phone.option('DE').locator('.option-name')).toHaveText('Deutschland')

    const shown = await names.evaluateAll(els => els.map(el => el.textContent ?? ''))
    await expect(names).toHaveText([...shown].sort(new Intl.Collator('de').compare))
  })

  test('should fire dsCountryChange when a country is selected', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE,FR" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const countrySpy = await phone.el.spyOnEvent('dsCountryChange')

    await phone.selectCountry('DE')

    await expect(countrySpy).toHaveReceivedEventTimes(1)
    await expect(countrySpy).toHaveReceivedEventDetail({ country: 'DE' })
    await phone.assertClosed()
  })

  test('should keep typed digits when switching country', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.fill('791234567')
    await phone.selectCountry('DE')

    await phone.assertNationalNumber('791 234567')
  })

  test('should fire dsChange once for a country switch that changes the value, and not again on the next blur', async ({
    page,
  }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.fill('791234567')
    await phone.blur()
    const changeSpy = await phone.el.spyOnEvent('dsChange')

    await phone.selectCountry('DE')
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail({
      value: '+49791234567',
      country: 'DE',
      nationalNumber: '791234567',
    })

    await phone.nativeInput.focus()
    await phone.blur()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
  })

  test('should restrict picker options to the countries allow-list', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.open()
    await phone.assertOpen()
    await expect(phone.option('CH')).toBeVisible()
    await expect(phone.option('DE')).toBeVisible()
    await expect(phone.option('FR')).toHaveCount(0)
  })

  test('should support keyboard selection and restore trigger focus on Escape', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE,FR" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const countrySpy = await phone.el.spyOnEvent('dsCountryChange')

    await phone.trigger.focus()
    await phone.trigger.press('Enter')
    await phone.assertOpen()
    await expect(phone.filter).toBeFocused()

    await phone.filter.fill('FR')
    await phone.filter.press('Enter')
    await expect(countrySpy).toHaveReceivedEventDetail({ country: 'FR' })
    await phone.assertClosed()
    await expect(phone.trigger).toBeFocused()

    await phone.trigger.press('Space')
    await phone.assertOpen()
    await phone.filter.press('Escape')
    await phone.assertClosed()
    await expect(phone.trigger).toBeFocused()
  })

  test('should keep the country picker within the viewport on a narrow screen', async ({ page }) => {
    const viewportWidth = 320
    await page.setViewportSize({ width: viewportWidth, height: 640 })
    await page.mount(`
      <div style="padding-inline: 3rem;">
        <ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>
      </div>
    `)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.open()

    const popupBox = await phone.el.locator('#popup').boundingBox()
    expect(popupBox).not.toBeNull()
    expect(popupBox!.x).toBeGreaterThanOrEqual(0)
    expect(popupBox!.x + popupBox!.width).toBeLessThanOrEqual(viewportWidth)
  })

  test('should not draw nested browser outlines around the keyboard-focused segments', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.trigger.focus()
    await phone.trigger.press('Tab')
    await phone.nativeInput.press('Shift+Tab')

    await expect(phone.trigger).toBeFocused()
    expect(await phone.trigger.evaluate(element => element.matches(':focus-visible'))).toBe(true)
    await expect(phone.trigger).toHaveCSS('outline-style', 'none')

    await phone.trigger.press('Tab')
    await expect(phone.nativeInput).toBeFocused()
    expect(await phone.nativeInput.evaluate(element => element.matches(':focus-visible'))).toBe(true)
    await expect(phone.nativeInput).toHaveCSS('outline-style', 'none')
  })

  test('should warn and fall back when country is outside the allow-list', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', message => {
      if (message.type() === 'warning') warnings.push(message.text())
    })

    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE" country="US"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await expect.poll(() => phone.el.evaluate(el => (el as HTMLDsPhoneInputElement).country)).toBe('CH')
    expect(warnings).toContain('[ds-phone-input] `country` "US" is not in `countries`. Falling back to "CH".')
  })
})

test.describe('country filter combobox semantics', () => {
  test('should expose the filter as a combobox that owns the active option', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE,FR" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await expect(phone.filter).toHaveAttribute('role', 'combobox')
    await expect(phone.filter).toHaveAttribute('aria-expanded', 'false')
    await expect(phone.filter).toHaveAttribute('aria-autocomplete', 'list')
    await expect(phone.filter).toHaveAttribute('aria-controls', 'country-list')

    await phone.trigger.click()
    await phone.assertOpen()
    await expect(phone.filter).toHaveAttribute('aria-expanded', 'true')
    await phone.filter.press('ArrowDown')
    await expect(phone.filter).toHaveAttribute('aria-activedescendant', /.+/)
    const activeId = await phone.filter.getAttribute('aria-activedescendant')
    await expect(phone.el.locator(`[id="${activeId}"]`)).toHaveAttribute('role', 'option')
    await expect(phone.listbox).not.toHaveAttribute('tabindex')
    await expect(phone.listbox).not.toHaveAttribute('aria-activedescendant')
  })
})

test.describe('paste', () => {
  test('should switch country from a pasted international number without dsCountryChange', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE,FR" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const countrySpy = await phone.el.spyOnEvent('dsCountryChange')
    const inputSpy = await phone.el.spyOnEvent('dsInput')

    await phone.paste('+33612345678')

    await expect(countrySpy).toHaveReceivedEventTimes(0)
    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail({
      value: '+33612345678',
      country: 'FR',
      nationalNumber: '612345678',
    })
  })
})

test.describe('international calling code input', () => {
  test('should keep the caret after a leading plus', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.type('+')

    await phone.assertNationalNumber('+')
    await expect.poll(() => phone.nativeInput.evaluate(input => (input as HTMLInputElement).selectionStart)).toBe(1)
  })

  test('should switch country and remove a typed + calling code from the number field', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE" initial-country="DE"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const countrySpy = await phone.el.spyOnEvent('dsCountryChange')

    await phone.fill('+41795012122')

    await expect(countrySpy).toHaveReceivedEventTimes(0)
    await expect.poll(() => phone.el.evaluate(el => (el as HTMLDsPhoneInputElement).country)).toBe('CH')
    await phone.assertNationalNumber('79 501 21 22')
    await phone.assertValue('+41795012122')
  })

  test('should switch country and remove a typed 00 calling code from the number field', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" countries="CH,DE" initial-country="DE"></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.fill('0041795012122')

    await expect.poll(() => phone.el.evaluate(el => (el as HTMLDsPhoneInputElement).country)).toBe('CH')
    await phone.assertNationalNumber('79 501 21 22')
    await phone.assertValue('+41795012122')
  })
})

test.describe('disabled', () => {
  test('trigger and number field should be disabled', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Phone number" initial-country="CH" disabled></ds-phone-input>`)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const inputSpy = await phone.el.spyOnEvent('dsInput')

    await phone.nativeInput.click({ force: true })
    await page.keyboard.type('79')

    await phone.assertToBeDisabled()
    await expect(phone.nativeInput).toHaveValue('')
    await expect(inputSpy).toHaveReceivedEventTimes(0)
  })

  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(
      `<form><ds-phone-input name="phone" label="Phone number" initial-country="CH" value="+41791234567"></ds-phone-input></form>`,
    )
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    expect(await getFormEntries(page)).toContainEqual(['phone', expect.anything()])

    await phone.el.evaluate((el: HTMLDsPhoneInputElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).not.toContainEqual(['phone', expect.anything()])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-phone-input name="phone" label="Phone number" initial-country="CH" value="+41791234567"></ds-phone-input></fieldset></form>`,
    )
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.assertToBeDisabled()
    expect(await getFormEntries(page)).not.toContainEqual(['phone', expect.anything()])

    await page.locator('fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toContainEqual(['phone', expect.anything()])
  })
})

test.describe('readonly', () => {
  test('picker should be disabled while the number field stays usable', async ({ page }) => {
    await page.mount(
      `<ds-phone-input label="Phone number" initial-country="CH" value="+41791234567" readonly></ds-phone-input>`,
    )
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.assertPickerDisabled()
    await expect(phone.nativeInput).toBeEnabled()
    await phone.assertNationalNumber('79 123 45 67')
  })
})

test.describe('form reset', () => {
  test('should reset to the initial E.164 value', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-phone-input name="phone" label="Phone number" initial-country="CH" value="+41791234567"></ds-phone-input>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.fill('791111111')
    await phone.blur()
    await phone.assertValue('+41791111111')

    await page.getByTestId('reset').click()
    await page.waitForChanges()
    await phone.assertValue('+41791234567')
    await phone.assertNationalNumber('79 123 45 67')
  })

  test('should reset like ds-counter when a listener on the form stops the reset event', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-phone-input name="phone" label="Phone number" initial-country="CH" value="+41791234567"></ds-phone-input>
        <ds-counter name="quantity" label="Quantity" value="3"></ds-counter>
      </form>
    `)
    await page.locator('form').evaluate(form => form.addEventListener('reset', ev => ev.stopPropagation()))
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))
    const counter = new DsCounter(page.locator('ds-counter'))

    await phone.fill('791111111')
    await phone.blur()
    await counter.increase()
    await resetForm(page)
    await page.waitForChanges()

    await counter.assertValue('3')
    await phone.assertValue('+41791234567')
  })

  test('should clear value, attribute and form value when reset and the control started empty', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-phone-input name="phone" label="Phone number" initial-country="CH"></ds-phone-input>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.fill('791234567')
    await phone.blur()
    await phone.assertValue('+41791234567')

    await page.getByTestId('reset').click()
    await page.waitForChanges()

    await phone.assertNationalNumber('')
    await expect(phone.el).toHaveJSProperty('value', null)
    await expect(phone.el).not.toHaveAttribute('value')
    expect(await getFormEntries(page)).toEqual([])
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-phone-input label="Label" required="false"></ds-phone-input>`)
    const phoneInput = new DsPhoneInput(page.locator('ds-phone-input'))

    await expect(phoneInput.el).toHaveJSProperty('required', false)
    await expect(phoneInput.nativeInput).toHaveJSProperty('required', false)
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-phone-input name="field" label="Label" initial-country="CH" ${attrs}></ds-phone-input>`, {
      disabledFieldset,
    })

  test('should make the form invalid when required and empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required and filled', async ({ page }) => {
    await mount(page, 'required value="+41791234567"')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should keep the form valid when required, empty and disabled', async ({ page }) => {
    await mount(page, 'required disabled')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should keep the form valid when required, empty and inside a disabled fieldset', async ({ page }) => {
    await mount(page, 'required', true)

    expect(await isFormValid(page)).toBe(true)
  })

  test('should keep the form valid when required, empty and readonly', async ({ page }) => {
    await mount(page, 'required readonly')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should keep the form valid when required="false"', async ({ page }) => {
    await mount(page, 'required="false"')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become valid while typing, before blur', async ({ page }) => {
    await mount(page, 'required')
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.type('791234567')
    await page.waitForChanges()

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become invalid again when the typed number is cleared before blur', async ({ page }) => {
    await mount(page, 'required')
    const phone = new DsPhoneInput(page.locator('ds-phone-input'))

    await phone.fill('791234567')
    await phone.fill('')
    await page.waitForChanges()

    expect(await isFormValid(page)).toBe(false)
  })
})
