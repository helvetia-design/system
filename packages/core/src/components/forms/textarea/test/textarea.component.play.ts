import {
  DsTextarea,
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
    await page.mount(`<ds-textarea label="Label"></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const inputSpy = await textarea.el.spyOnEvent('dsInput')

    await textarea.fill('hello')

    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail('hello')
  })

  test('should fire dsChange with value on blur', async ({ page }) => {
    await page.mount(`<ds-textarea label="Label"></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const changeSpy = await textarea.el.spyOnEvent('dsChange')

    await textarea.fill('hello')
    await textarea.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('hello')
  })

  test('should not fire dsChange when value is unchanged on blur', async ({ page }) => {
    await page.mount(`<ds-textarea label="Label" value="hello"></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const changeSpy = await textarea.el.spyOnEvent('dsChange')

    await textarea.nativeTextarea.focus()
    await textarea.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should keep a value the app set while focused and emit it on blur', async ({ page }) => {
    await page.mount(`<ds-textarea label="Label" value="initial"></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const changeSpy = await textarea.el.spyOnEvent('dsChange')

    await textarea.nativeTextarea.focus()
    await textarea.el.evaluate((el: HTMLDsTextareaElement) => {
      el.value = 'app-set'
    })
    await page.waitForChanges()
    await textarea.blur()

    await textarea.assertValue('app-set')
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('app-set')
  })

  test('should not fire dsChange on blur when value was set while unfocused', async ({ page }) => {
    await page.mount(`<ds-textarea label="Label" value="initial"></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const changeSpy = await textarea.el.spyOnEvent('dsChange')

    await textarea.el.evaluate((el: HTMLDsTextareaElement) => {
      el.value = 'app-set'
    })
    await page.waitForChanges()
    await textarea.nativeTextarea.focus()
    await textarea.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('disabled', () => {
  test('native textarea should be disabled', async ({ page }) => {
    await page.mount(`<ds-textarea label="Label" value="Fixed" disabled></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const inputSpy = await textarea.el.spyOnEvent('dsInput')

    await textarea.nativeTextarea.click({ force: true })
    await page.keyboard.type('x')

    await textarea.assertToBeDisabled()
    await textarea.assertValue('Fixed')
    await expect(inputSpy).toHaveReceivedEventTimes(0)
  })

  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-textarea name="field" label="Label" value="initial"></ds-textarea></form>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    expect(await getFormEntries(page)).toEqual([['field', 'initial']])

    await textarea.el.evaluate((el: HTMLDsTextareaElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-textarea name="field" label="Label" value="initial"></ds-textarea></fieldset></form>`,
    )
    const textarea = new DsTextarea(page.locator('ds-textarea'))

    await textarea.assertToBeDisabled()
    expect(await getFormEntries(page)).toEqual([])

    await page.locator('fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'initial']])
  })
})

test.describe('readonly', () => {
  test('should not change value or fire dsChange when readonly', async ({ page }) => {
    await page.mount(`<ds-textarea label="Label" value="Fixed" readonly></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const changeSpy = await textarea.el.spyOnEvent('dsChange')

    await textarea.nativeTextarea.click()
    await expect(textarea.nativeTextarea).toBeFocused()
    await page.keyboard.type('typed')
    await textarea.blur()

    await expect(textarea.nativeTextarea).toHaveJSProperty('readOnly', true)
    await textarea.assertValue('Fixed')
    await expect(textarea.el).toHaveJSProperty('value', 'Fixed')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('debounce', () => {
  test('should delay dsChange by the debounce time', async ({ page }) => {
    await page.mount(`<ds-textarea label="Label" debounce="1000"></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const changeSpy = await textarea.el.spyOnEvent('dsChange')

    await textarea.nativeTextarea.pressSequentially('abc')
    await textarea.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect.poll(() => changeSpy.length).toBe(1)
    await expect(changeSpy).toHaveReceivedEventDetail('abc')
  })

  test('should apply a debounce that is set at runtime', async ({ page }) => {
    await page.mount(`<ds-textarea label="Label"></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const changeSpy = await textarea.el.spyOnEvent('dsChange')

    await textarea.el.evaluate((el: HTMLDsTextareaElement) => (el.debounce = 1000))
    await page.waitForChanges()
    await textarea.nativeTextarea.pressSequentially('abc')
    await textarea.blur()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect.poll(() => changeSpy.length).toBe(1)
    await expect(changeSpy).toHaveReceivedEventDetail('abc')
  })
})

test.describe('form reset', () => {
  test('should reset to initial value', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-textarea name="notes" label="Notes" value="Initial value"></ds-textarea>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const textarea = new DsTextarea(page.locator('ds-textarea'))
    const changeSpy = await textarea.el.spyOnEvent('dsChange')

    await textarea.fill('Changed value')
    await textarea.blur()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('Changed value')

    await page.getByTestId('reset').click()
    await textarea.assertValue('Initial value')
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-textarea label="Label" required="false"></ds-textarea>`)
    const textarea = new DsTextarea(page.locator('ds-textarea'))

    await expect(textarea.el).toHaveJSProperty('required', false)
    await expect(textarea.nativeTextarea).toHaveJSProperty('required', false)
  })
})

test.describe('native form', () => {
  const mount = (page: DsPage) =>
    page.mount(`<form><ds-textarea name="field" label="Label" value="initial"></ds-textarea></form>`)

  test('should submit the typed value', async ({ page }) => {
    await mount(page)
    const control = new DsTextarea(page.locator('ds-textarea'))

    await control.fill('typed')
    await control.blur()

    expect(await getFormEntries(page)).toEqual([['field', 'typed']])
  })

  test('should submit a programmatic value', async ({ page }) => {
    await mount(page)
    const control = new DsTextarea(page.locator('ds-textarea'))

    await control.el.evaluate((el: HTMLElement & { value: string }) => {
      el.value = 'programmatic'
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'programmatic']])
  })

  test('should submit the initial value after form.reset()', async ({ page }) => {
    await mount(page)
    const control = new DsTextarea(page.locator('ds-textarea'))

    await control.fill('typed')
    await control.blur()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'initial']])
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-textarea name="field" label="Label" ${attrs}></ds-textarea>`, { disabledFieldset })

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

  test('should keep the form valid when required="false"', async ({ page }) => {
    await mount(page, 'required="false"')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become valid while typing, before blur', async ({ page }) => {
    await mount(page, 'required')
    const textarea = new DsTextarea(page.locator('ds-textarea'))

    await textarea.fill('abc')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become invalid again when the typed text is cleared before blur', async ({ page }) => {
    await mount(page, 'required value="abc"')
    const textarea = new DsTextarea(page.locator('ds-textarea'))

    await textarea.fill('')

    expect(await isFormValid(page)).toBe(false)
  })
})
