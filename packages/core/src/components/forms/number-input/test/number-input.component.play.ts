import {
  DsNumberInput,
  DsPage,
  expect,
  getFormEntries,
  isFormValid,
  mountInForm,
  resetForm,
  test,
} from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should fire dsInput with numeric value on fill', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')

    await input.fill('42')

    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail(42)
  })

  test('should fire dsChange with numeric value on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('100')
    await input.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(100)
  })

  test('should not fire dsChange when value is unchanged on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" value="42"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.focus()
    await input.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('value assigned after load', () => {
  test('should render a value that is assigned after the component has loaded', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="2" suffix="CHF"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.assertValue('')

    await input.el.evaluate((el: HTMLDsNumberInputElement) => {
      el.value = 42.15
    })
    await page.waitForChanges()

    await input.assertValue('42.15 CHF')
  })

  test('should render a value that is re-assigned to the same number after the component has loaded', async ({
    page,
  }) => {
    await page.mount(`<ds-number-input label="Label" decimal="2" suffix="CHF"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.el.evaluate((el: HTMLDsNumberInputElement) => {
      el.value = 42.15
      el.value = 42.15
    })
    await page.waitForChanges()

    await input.assertValue('42.15 CHF')
  })
})

test.describe('decimal', () => {
  test('should emit decimal value when decimal="2"', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="2"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('42.5')
    await input.blur()

    await expect(changeSpy).toHaveReceivedEventDetail(42.5)
  })

  test('should emit null for empty input with decimal="2"', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" value="42" decimal="2"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.clear()
    await expect(inputSpy).toHaveReceivedEventDetail(null)

    await input.blur()
    await expect.poll(() => changeSpy.length).toBe(1)
    await expect(changeSpy).toHaveReceivedEventDetail(null)
  })

  test('should round to the decimal places on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="2"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('1.239')
    await input.blur()

    await input.assertValue('1.24')
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(1.24)
  })
})

test.describe('invalid input', () => {
  test('should keep the previous value and not fire dsInput when text is pasted', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" value="42"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')

    await input.nativeInput.focus()
    await input.nativeInput.selectText()
    await page.keyboard.insertText('abc')
    await page.waitForChanges()

    await input.assertValue('42')
    await expect(inputSpy).toHaveReceivedEventTimes(0)
  })

  test('should keep an empty field empty when text is pasted', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')

    await input.nativeInput.focus()
    await page.keyboard.insertText('abc')
    await page.waitForChanges()

    await input.assertValue('')
    await expect(inputSpy).toHaveReceivedEventTimes(0)
  })

  test('should not accept typed letters in an empty field', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.nativeInput.focus()
    await page.keyboard.type('abc')
    await page.waitForChanges()

    await input.assertValue('')
  })
})

test.describe('locale formatting', () => {
  test('should format the value with thousand separators and suffix on blur and on a region change', async ({
    page,
  }) => {
    await page.mount(`<ds-number-input label="Label" decimal="2" suffix="CHF"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.fill('1234.5')
    await input.blur()
    await input.assertValue(/^1[’']234\.50 CHF$/)

    await page.evaluate(() => {
      const config = (window as any).DesignSystem.config
      config.language = 'en'
      config.region = 'DE'
    })
    await page.waitForChanges()

    await input.assertValue('1.234,50 CHF')
  })
})

test.describe('onlyPositive', () => {
  test('should block negative sign when onlyPositive', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" only-positive></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.nativeInput.focus()
    await input.nativeInput.press('-')
    await input.nativeInput.type('5')
    await input.blur()

    await input.assertValue('5')
  })

  test('should reject a pasted negative value when onlyPositive', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" only-positive></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('-5')

    await input.assertValue('')
    await expect(inputSpy).toHaveReceivedEventTimes(0)

    await input.blur()

    await input.assertValue('')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should clear a negative value on blur when onlyPositive', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" value="-5" only-positive></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.nativeInput.focus()
    await input.blur()

    await input.assertValue('')
  })
})

test.describe('min and max', () => {
  test('should keep the value of a readonly field on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" readonly min="0" max="100" value="150"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.focus()
    await input.blur()

    await input.assertValue('150')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should ignore an invalid bound', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" min="1,5" max="abc"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('7')
    await input.blur()

    await input.assertValue('7')
    await expect(changeSpy).toHaveReceivedEventDetail(7)
  })

  test('should warn once per invalid bound', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning') warnings.push(msg.text())
    })
    await page.mount(`<ds-number-input label="Label" min="1,5"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.fill('7')
    await input.blur()
    await input.nativeInput.focus()
    await input.blur()

    const boundWarnings = warnings.filter(text => text.includes('[ds-number-input]') && text.includes('min'))
    expect(boundWarnings).toHaveLength(1)
  })

  test('should round min up to the decimal places', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" min="0.5"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.fill('0')
    await input.blur()

    await input.assertValue('1')
  })

  test('should clamp to max on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" min="0" max="100"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('150')
    await input.blur()

    await input.assertValue('100')
    await expect(changeSpy).toHaveReceivedEventDetail(100)
  })

  test('should clamp to min on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" min="10" max="100"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('3')
    await input.blur()

    await input.assertValue('10')
    await expect(changeSpy).toHaveReceivedEventDetail(10)
  })
})

test.describe('typing over a selection', () => {
  test('should accept a minus sign over a fully selected value', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" value="42"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.nativeInput.focus()
    await input.nativeInput.evaluate((el: HTMLInputElement) => el.setSelectionRange(0, 2))
    await input.nativeInput.press('-')

    await input.assertValue('-')
  })

  test('should replace the selected decimals', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="2" value="1.55"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.nativeInput.focus()
    await input.nativeInput.evaluate((el: HTMLInputElement) => el.setSelectionRange(2, 4))
    await input.nativeInput.press('9')

    await input.assertValue('1.9')
  })

  test('should accept a decimal separator over a fully selected value', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="2" value="1.55"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.nativeInput.focus()
    await input.nativeInput.evaluate((el: HTMLInputElement) => el.setSelectionRange(0, 4))
    await input.nativeInput.press('.')

    await input.assertValue('.')
  })
})

test.describe('exactNumber', () => {
  test('should display 0 when empty and exactNumber is set', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" exact-number></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.assertValue('0')
  })
})

test.describe('disabled', () => {
  test('native input should be disabled', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" value="42" disabled></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')

    await input.nativeInput.click({ force: true })
    await page.keyboard.type('7')

    await input.assertToBeDisabled()
    await input.assertValue('42')
    await expect(inputSpy).toHaveReceivedEventTimes(0)
  })

  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-number-input name="field" label="Label" value="42"></ds-number-input></form>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    expect(await getFormEntries(page)).toEqual([['field', '42']])

    await input.el.evaluate((el: HTMLDsNumberInputElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-number-input name="field" label="Label" value="42"></ds-number-input></fieldset></form>`,
    )
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.assertToBeDisabled()
    expect(await getFormEntries(page)).toEqual([])

    await page.locator('fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', '42']])
  })
})

test.describe('readonly', () => {
  test('should not change value or fire dsChange when readonly', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" value="42" readonly></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.click()
    await expect(input.nativeInput).toBeFocused()
    await page.keyboard.type('7')
    await input.blur()

    await expect(input.nativeInput).toHaveJSProperty('readOnly', true)
    await input.assertValue('42')
    await expect(input.el).toHaveJSProperty('value', 42)
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('debounce', () => {
  test('should delay dsChange by the debounce time', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" debounce="1000"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('123')
    await input.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect.poll(() => changeSpy.length).toBe(1)
    await expect(changeSpy).toHaveReceivedEventDetail(123)
  })

  test('should apply a debounce that is set at runtime', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.el.evaluate((el: HTMLDsNumberInputElement) => (el.debounce = 1000))
    await page.waitForChanges()
    await input.fill('123')
    await input.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect.poll(() => changeSpy.length).toBe(1)
    await expect(changeSpy).toHaveReceivedEventDetail(123)
  })
})

test.describe('form reset', () => {
  test('should reset to initial value', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-number-input name="amount" label="Amount" value="100"></ds-number-input>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.clear()
    await input.fill('999')
    await input.blur()
    await page.waitForChanges()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(999)

    await page.getByTestId('reset').click()
    await page.waitForChanges()
    await expect(changeSpy).toHaveReceivedEventDetail(100)
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" required="false"></ds-number-input>`)
    const numberInput = new DsNumberInput(page.locator('ds-number-input'))

    await expect(numberInput.el).toHaveJSProperty('required', false)
    await expect(numberInput.nativeInput).toHaveJSProperty('required', false)
  })
})

test.describe('native form', () => {
  const mount = (page: DsPage) =>
    page.mount(`<form><ds-number-input name="field" label="Label" value="42"></ds-number-input></form>`)

  test('should submit the typed value', async ({ page }) => {
    await mount(page)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.fill('100')
    await input.blur()

    expect(await getFormEntries(page)).toEqual([['field', '100']])
  })

  test('should submit a programmatic value', async ({ page }) => {
    await mount(page)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.el.evaluate((el: HTMLDsNumberInputElement) => {
      el.value = 7
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', '7']])
  })

  test('should not fire dsChange on focus and blur after a programmatic value', async ({ page }) => {
    await mount(page)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.el.evaluate((el: HTMLDsNumberInputElement) => {
      el.value = 7
    })
    await page.waitForChanges()
    await input.nativeInput.focus()
    await input.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should submit the initial value after form.reset()', async ({ page }) => {
    await mount(page)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.fill('100')
    await input.blur()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', '42']])
  })

  test('should restore the initial value on form.reset() after a programmatic value', async ({ page }) => {
    await mount(page)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.el.evaluate((el: HTMLDsNumberInputElement) => {
      el.value = 7
    })
    await page.waitForChanges()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', '42']])
    await expect(input.el).toHaveJSProperty('value', 42)
  })
})

test.describe('partial decimal input', () => {
  const setRegion = (page: DsPage, language: string, region: string) =>
    page.evaluate(
      ([l, r]) => {
        const config = (window as any).DesignSystem.config
        config.language = l
        config.region = r
      },
      [language, region],
    )

  test('should keep a leading decimal comma in a comma locale and commit 0.5 on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="1"></ds-number-input>`)
    await setRegion(page, 'de', 'DE')
    await page.waitForChanges()
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.focus()
    await input.nativeInput.press(',')
    await input.assertValue(',')
    await input.nativeInput.press('5')
    await input.assertValue(',5')
    await expect(inputSpy).toHaveReceivedEventDetail(0.5)

    await input.blur()
    await expect(changeSpy).toHaveReceivedEventDetail(0.5)
  })

  test('should keep each intermediate state of -,5 in a comma locale', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="1"></ds-number-input>`)
    await setRegion(page, 'de', 'DE')
    await page.waitForChanges()
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.focus()
    for (const [key, expected] of [
      ['-', '-'],
      [',', '-,'],
      ['5', '-,5'],
    ]) {
      await input.nativeInput.press(key)
      await input.assertValue(expected)
    }

    await input.blur()
    await page.waitForChanges()
    await expect(changeSpy).toHaveReceivedEventDetail(-0.5)
  })

  test('should keep each intermediate state of -.5 in a dot locale', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="1"></ds-number-input>`)
    await setRegion(page, 'de', 'CH')
    await page.waitForChanges()
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.focus()
    for (const [key, expected] of [
      ['-', '-'],
      ['.', '-.'],
      ['5', '-.5'],
    ]) {
      await input.nativeInput.press(key)
      await input.assertValue(expected)
    }

    await input.blur()
    await page.waitForChanges()
    await expect(changeSpy).toHaveReceivedEventDetail(-0.5)
  })

  test('should keep -. from a mobile decimal keypad in a comma locale', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="1"></ds-number-input>`)
    await setRegion(page, 'de', 'DE')
    await page.waitForChanges()
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.focus()
    for (const [key, expected] of [
      ['-', '-'],
      ['.', '-.'],
      ['5', '-.5'],
    ]) {
      await input.nativeInput.press(key)
      await input.assertValue(expected)
    }

    await input.blur()
    await page.waitForChanges()
    await expect(changeSpy).toHaveReceivedEventDetail(-0.5)
  })

  test('should still revert letters', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="1"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.nativeInput.fill('a')

    await input.assertValue('')
  })
})

test.describe('pattern', () => {
  test('should set and remove the pattern attribute on the native input after load', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    await expect(input.nativeInput).not.toHaveAttribute('pattern', /.*/)

    await input.el.evaluate((el: HTMLDsNumberInputElement) => {
      el.pattern = '[0-9]*'
    })
    await page.waitForChanges()
    await expect(input.nativeInput).toHaveAttribute('pattern', '[0-9]*')

    await input.el.evaluate((el: HTMLDsNumberInputElement) => {
      el.pattern = ''
    })
    await page.waitForChanges()
    await expect(input.nativeInput).not.toHaveAttribute('pattern', /.*/)
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-number-input name="field" label="Label" ${attrs}></ds-number-input>`, { disabledFieldset })

  test('should make the form invalid when required and empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required and filled', async ({ page }) => {
    await mount(page, 'required value="42"')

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
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.fill('5')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become invalid again when the typed number is cleared before blur', async ({ page }) => {
    await mount(page, 'required value="5"')
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.fill('')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should count the value 0 as filled', async ({ page }) => {
    await mount(page, 'required')
    const input = new DsNumberInput(page.locator('ds-number-input'))

    await input.fill('0')
    expect(await isFormValid(page)).toBe(true)

    await input.blur()
    expect(await isFormValid(page)).toBe(true)
  })
})
