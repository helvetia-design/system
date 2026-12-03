import { DsNumberInput, DsPage, expect, getFormEntries, resetForm, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should fire dsInput with numeric value on fill', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')

    await input.fill('42')

    expect(inputSpy).toHaveReceivedEventTimes(1)
    expect(inputSpy).toHaveReceivedEventDetail(42)
  })

  test('should fire dsChange with numeric value on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('100')
    await input.blur()

    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(100)
  })

  test('should not fire dsChange when value is unchanged on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" value="42"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.focus()
    await input.blur()

    expect(changeSpy).toHaveReceivedEventTimes(0)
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

    expect(changeSpy).toHaveReceivedEventDetail(42.5)
  })

  test('should emit null for empty input with decimal="2"', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" value="42" decimal="2"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.clear()
    expect(inputSpy).toHaveReceivedEventDetail(null)

    await input.blur()
    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(null)
  })

  test('should round to the decimal places on blur', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" decimal="2"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('1.239')
    await input.blur()

    await input.assertValue('1.24')
    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(1.24)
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
    expect(inputSpy).toHaveReceivedEventTimes(0)
  })

  test('should keep an empty field empty when text is pasted', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')

    await input.nativeInput.focus()
    await page.keyboard.insertText('abc')
    await page.waitForChanges()

    await input.assertValue('')
    expect(inputSpy).toHaveReceivedEventTimes(0)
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
    expect(inputSpy).toHaveReceivedEventTimes(0)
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
    expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('debounce', () => {
  test('should delay dsChange by the debounce time', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label" debounce="1000"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.pressSequentially('123')
    await input.blur()

    expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect.poll(() => changeSpy.length).toBe(1)
    expect(changeSpy).toHaveReceivedEventDetail(123)
  })

  test('should apply a debounce that is set at runtime', async ({ page }) => {
    await page.mount(`<ds-number-input label="Label"></ds-number-input>`)
    const input = new DsNumberInput(page.locator('ds-number-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.el.evaluate((el: HTMLDsNumberInputElement) => (el.debounce = 1000))
    await page.waitForChanges()
    await input.nativeInput.pressSequentially('123')
    await input.blur()

    expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect.poll(() => changeSpy.length).toBe(1)
    expect(changeSpy).toHaveReceivedEventDetail(123)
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
    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(999)

    await page.getByTestId('reset').click()
    await page.waitForChanges()
    expect(changeSpy).toHaveReceivedEventDetail(100)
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

    expect(changeSpy).toHaveReceivedEventTimes(0)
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
