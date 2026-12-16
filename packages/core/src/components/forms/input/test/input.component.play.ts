import {
  DsInput,
  DsPage,
  expect,
  getFormEntries,
  isFormValid,
  mountInForm,
  resetForm,
  test,
} from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should fire dsInput on fill', async ({ page }) => {
    await page.mount(`<ds-input label="Label"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')

    await input.fill('hello')

    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail('hello')
  })

  test('should fire dsChange with value on blur', async ({ page }) => {
    await page.mount(`<ds-input label="Label"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('hello')
    await input.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('hello')
  })

  test('should not fire dsChange when value is unchanged on blur', async ({ page }) => {
    await page.mount(`<ds-input label="Label" value="hello"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.focus()
    await input.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should keep a value the app set while focused and emit it on blur', async ({ page }) => {
    await page.mount(`<ds-input label="Label" value="initial"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.nativeInput.focus()
    await input.el.evaluate((el: HTMLDsInputElement) => {
      el.value = 'app-set'
    })
    await page.waitForChanges()
    await input.blur()

    await input.assertValue('app-set')
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('app-set')
  })

  test('should not fire dsChange on blur when value was set while unfocused', async ({ page }) => {
    await page.mount(`<ds-input label="Label" value="initial"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.el.evaluate((el: HTMLDsInputElement) => {
      el.value = 'app-set'
    })
    await page.waitForChanges()
    await input.nativeInput.focus()
    await input.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('allowed-key-press', () => {
  test('should block keys outside the pattern and keep typing digits and Backspace working', async ({ page }) => {
    await page.mount(`<ds-input label="Label" allowed-key-press="[0-9]"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))

    await input.nativeInput.focus()
    await page.keyboard.press('a')
    await input.assertValue('')

    await page.keyboard.type('123')
    await input.assertValue('123')

    await page.keyboard.press('Backspace')
    await input.assertValue('12')
  })
})

test.describe('suffix', () => {
  test('should show the suffix after blur and the plain value while focused', async ({ page }) => {
    await page.mount(`<ds-input label="Label" suffix="CHF" value="10"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))

    await input.assertValue('10 CHF')

    await input.nativeInput.focus()
    await input.assertValue('10')

    await input.blur()
    await input.assertValue('10 CHF')
  })
})

test.describe('debounce', () => {
  test('should emit dsChange no earlier than the debounce delay after blur', async ({ page }) => {
    await page.mount(`<ds-input label="Label" debounce="200"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')
    await input.el.evaluate(el => {
      const w = window as unknown as { changeAt: number[] }
      w.changeAt = []
      el.addEventListener('dsChange', () => w.changeAt.push(performance.now()))
    })

    await input.fill('hello')
    const blurAt = await input.nativeInput.evaluate(el => {
      const at = performance.now()
      el.blur()
      return at
    })

    await expect.poll(() => changeSpy.length).toBe(1)
    const changeAt = await page.evaluate(() => (window as unknown as { changeAt: number[] }).changeAt)
    expect(changeAt).toHaveLength(1)
    expect(changeAt[0]! - blurAt).toBeGreaterThanOrEqual(190)
    await expect(changeSpy).toHaveReceivedEventDetail('hello')
  })
})

test.describe('disabled', () => {
  test('native input should be disabled', async ({ page }) => {
    await page.mount(`<ds-input label="Label" value="Fixed" disabled></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')

    await input.assertToBeDisabled()
    await expect(inputSpy).toHaveReceivedEventTimes(0)
  })

  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-input name="hero" label="Hero" value="Steve Rogers"></ds-input></form>`)
    const input = new DsInput(page.locator('ds-input'))
    expect(await getFormEntries(page)).toContainEqual(['hero', expect.anything()])

    await input.el.evaluate((el: HTMLDsInputElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).not.toContainEqual(['hero', expect.anything()])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-input name="hero" label="Hero" value="Steve Rogers"></ds-input></fieldset></form>`,
    )
    const input = new DsInput(page.locator('ds-input'))

    await input.assertToBeDisabled()
    expect(await getFormEntries(page)).not.toContainEqual(['hero', expect.anything()])

    await page.locator('fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toContainEqual(['hero', expect.anything()])
  })
})

test.describe('form reset', () => {
  test('should reset to initial value', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-input name="hero" label="Hero" value="Steve Rogers"></ds-input>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const input = new DsInput(page.locator('ds-input'))
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.clear()
    await input.fill('Tony Stark')
    await input.blur()
    await page.waitForChanges()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('Tony Stark')

    await page.getByTestId('reset').click()
    await page.waitForChanges()
    await input.assertValue('Steve Rogers')
  })
})

test.describe('formatter', () => {
  test('vehicle-registration-number: formats digits and emits formatted value', async ({ page }) => {
    await page.mount(`<ds-input label="VRN" mask="vehicle-registration-number"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('123456789')
    await input.assertValue('123.456.789')
    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail('123.456.789')

    await input.blur()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('123.456.789')
  })

  test('vehicle-registration-number: pre-filled value is displayed formatted', async ({ page }) => {
    await page.mount(`<ds-input label="VRN" mask="vehicle-registration-number" value="123456789"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    await input.assertValue('123.456.789')
  })

  test('contract-number: formats digits and emits formatted value', async ({ page }) => {
    await page.mount(`<ds-input label="Contract" mask="contract-number"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('9087654321')
    await input.assertValue('90/8.765.432-1')
    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail('90/8.765.432-1')

    await input.blur()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('90/8.765.432-1')
  })

  test('claim-number: formats digits and emits formatted value', async ({ page }) => {
    await page.mount(`<ds-input label="Claim" mask="claim-number"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('73001217169')
    await input.assertValue('73/001217/16.9')
    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail('73/001217/16.9')

    await input.blur()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('73/001217/16.9')
  })

  test('be-iban: formats digits and emits formatted value', async ({ page }) => {
    await page.mount(`<ds-input label="IBAN" mask="be-iban"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))
    const inputSpy = await input.el.spyOnEvent('dsInput')
    const changeSpy = await input.el.spyOnEvent('dsChange')

    await input.fill('68539007547034')
    await input.assertValue('BE68 5390 0754 7034')
    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail('BE68 5390 0754 7034')

    await input.blur()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('BE68 5390 0754 7034')
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-input label="Label" required="false"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))

    await expect(input.el).toHaveJSProperty('required', false)
    await expect(input.nativeInput).toHaveJSProperty('required', false)
  })

  test('should follow required attribute changes after load', async ({ page }) => {
    await page.mount(`<ds-input label="Label" required="false"></ds-input>`)
    const input = new DsInput(page.locator('ds-input'))

    await input.el.evaluate(el => el.setAttribute('required', 'true'))
    await page.waitForChanges()
    await expect(input.el).toHaveJSProperty('required', true)
    await expect(input.nativeInput).toHaveJSProperty('required', true)

    await input.el.evaluate(el => el.setAttribute('required', 'false'))
    await page.waitForChanges()
    await expect(input.el).toHaveJSProperty('required', false)
    await expect(input.nativeInput).toHaveJSProperty('required', false)
  })
})

test.describe('native form', () => {
  const mount = (page: DsPage) =>
    page.mount(`<form><ds-input name="field" label="Label" value="initial"></ds-input></form>`)

  test('should submit the typed value', async ({ page }) => {
    await mount(page)
    const control = new DsInput(page.locator('ds-input'))

    await control.fill('typed')
    await control.blur()

    expect(await getFormEntries(page)).toEqual([['field', 'typed']])
  })

  test('should submit a programmatic value', async ({ page }) => {
    await mount(page)
    const control = new DsInput(page.locator('ds-input'))

    await control.el.evaluate((el: HTMLElement & { value: string }) => {
      el.value = 'programmatic'
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'programmatic']])
  })

  test('should submit the initial value after form.reset()', async ({ page }) => {
    await mount(page)
    const control = new DsInput(page.locator('ds-input'))

    await control.fill('typed')
    await control.blur()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'initial']])
  })

  test.describe('type="file"', () => {
    const mountFile = (page: DsPage) =>
      page.mount(`<form><ds-input type="file" multiple name="docs" label="Files"></ds-input></form>`)

    const fileEntries = (page: DsPage) =>
      page.evaluate(() => {
        const entries: [string, string][] = []
        new FormData(document.querySelector('form') as HTMLFormElement).forEach((value, key) =>
          entries.push([key, value instanceof File ? value.name : value]),
        )
        return entries
      })

    test('should submit the selected files instead of the fake path', async ({ page }) => {
      await mountFile(page)
      const control = new DsInput(page.locator('ds-input'))

      await control.nativeInput.setInputFiles([
        { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') },
        { name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.from('b') },
      ])
      await page.waitForChanges()

      expect(await fileEntries(page)).toEqual([
        ['docs', 'a.txt'],
        ['docs', 'b.txt'],
      ])
    })

    test('should submit no file after form.reset()', async ({ page }) => {
      await mountFile(page)
      const control = new DsInput(page.locator('ds-input'))

      await control.nativeInput.setInputFiles([{ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('a') }])
      await page.waitForChanges()
      await resetForm(page)
      await page.waitForChanges()

      expect(await fileEntries(page)).toEqual([['docs', '']])
    })
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-input name="field" label="Label" ${attrs}></ds-input>`, { disabledFieldset })

  test('should make the form invalid when required and empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required and filled', async ({ page }) => {
    await mount(page, 'required value="Steve"')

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

  test('should become valid while typing, before the value is committed on blur', async ({ page }) => {
    await mount(page, 'required')
    const input = new DsInput(page.locator('ds-input'))

    await input.fill('abc')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become invalid again when the typed text is cleared before blur', async ({ page }) => {
    await mount(page, 'required value="abc"')
    const input = new DsInput(page.locator('ds-input'))

    await input.fill('')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required="false"', async ({ page }) => {
    await mount(page, 'required="false"')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should focus its native input when the form is reported invalid', async ({ page }) => {
    await mount(page, 'required')

    const focused = await page.evaluate(() => {
      ;(document.querySelector('form') as HTMLFormElement).reportValidity()
      return document.querySelector('ds-input')?.shadowRoot?.activeElement?.tagName
    })

    expect(focused).toBe('INPUT')
  })

  test('should become invalid again after form.reset() while focused with typed text', async ({ page }) => {
    await mount(page, 'required')
    const input = new DsInput(page.locator('ds-input'))

    await input.fill('abc')
    await resetForm(page)

    await expect.poll(() => isFormValid(page)).toBe(false)
  })
})
