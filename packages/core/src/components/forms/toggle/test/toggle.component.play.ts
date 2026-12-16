import {
  DsPage,
  DsToggle,
  expect,
  getFormEntries,
  isFormValid,
  mountInForm,
  resetForm,
  test,
} from '@helvetia-design/playwright'

test.describe('dsChange', () => {
  test('should fire dsChange with true when checked', async ({ page }) => {
    await page.mount(`<ds-toggle value="on">Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const changeSpy = await toggle.el.spyOnEvent('dsChange')

    await toggle.check()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(true)
  })

  test('should fire dsChange with false when unchecked', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" checked>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const changeSpy = await toggle.el.spyOnEvent('dsChange')

    await toggle.uncheck()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(false)
  })
})

test.describe('dsFocus and dsBlur', () => {
  test('should fire dsFocus on focus', async ({ page }) => {
    await page.mount(`<ds-toggle value="on">Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const focusSpy = await toggle.el.spyOnEvent('dsFocus')

    await toggle.nativeInput.focus()

    await expect(focusSpy).toHaveReceivedEventTimes(1)
  })

  test('should fire dsBlur on blur', async ({ page }) => {
    await page.mount(`<ds-toggle value="on">Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const blurSpy = await toggle.el.spyOnEvent('dsBlur')

    await toggle.nativeInput.focus()
    await toggle.nativeInput.blur()

    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })
})

test.describe('disabled', () => {
  test('native input should be disabled', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" disabled>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const changeSpy = await toggle.el.spyOnEvent('dsChange')

    await toggle.assertToBeDisabled()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not fire dsFocus or dsBlur when disabled', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" disabled>Toggle</ds-toggle><button>After</button>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const focusSpy = await toggle.el.spyOnEvent('dsFocus')
    const blurSpy = await toggle.el.spyOnEvent('dsBlur')

    await toggle.nativeInput.click({ force: true })
    await page.locator('button').focus()

    await toggle.assertToBeUnchecked()
    await expect(focusSpy).toHaveReceivedEventTimes(0)
    await expect(blurSpy).toHaveReceivedEventTimes(0)
  })

  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-toggle name="field" value="yes" checked>Toggle</ds-toggle></form>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    expect(await getFormEntries(page)).toEqual([['field', 'yes']])

    await toggle.el.evaluate((el: HTMLDsToggleElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-toggle name="field" value="yes" checked>Toggle</ds-toggle></fieldset></form>`,
    )
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await toggle.assertToBeDisabled()
    expect(await getFormEntries(page)).toEqual([])

    await page.locator('fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'yes']])
  })
})

test.describe('value', () => {
  test('should submit the new value after a programmatic value change while checked', async ({ page }) => {
    await page.mount(`<form><ds-toggle name="field" value="yes" checked>Toggle</ds-toggle></form>`)

    await page.locator('ds-toggle').evaluate((el: HTMLDsToggleElement) => (el.value = 'accepted'))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'accepted']])
  })

  test('should accept a numeric value without a validation error and submit it as a string', async ({ page }) => {
    const errors: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.mount(`<form><ds-toggle name="field" checked>Toggle</ds-toggle></form>`)

    await page.locator('ds-toggle').evaluate((el: HTMLDsToggleElement) => (el.value = 5))
    await page.waitForChanges()

    expect(errors).toEqual([])
    expect(await getFormEntries(page)).toEqual([['field', '5']])
  })

  test('should submit "on" when the value attribute is removed while checked', async ({ page }) => {
    await page.mount(`<form><ds-toggle name="field" value="yes" checked>Toggle</ds-toggle></form>`)

    await page.locator('ds-toggle').evaluate((el: HTMLDsToggleElement) => el.removeAttribute('value'))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'on']])
  })
})

test.describe('readonly', () => {
  test('native input should stay enabled and focusable when readonly', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" readonly>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.nativeInput).toBeEnabled()
    await page.keyboard.press('Tab')
    await expect(toggle.nativeInput).toBeFocused()
  })

  test('should set aria-readonly only when readonly', async ({ page }) => {
    await page.mount(
      `<ds-toggle id="ro" value="on" readonly>Toggle</ds-toggle><ds-toggle id="rw" value="on">Toggle</ds-toggle>`,
    )
    const readonlyToggle = new DsToggle(page.locator('#ro'))
    const editableToggle = new DsToggle(page.locator('#rw'))

    await expect(readonlyToggle.nativeInput).toHaveAttribute('aria-readonly', 'true')
    await expect(editableToggle.nativeInput).not.toHaveAttribute('aria-readonly', /.*/)
  })

  test('should not change on Space or fire dsChange when readonly', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" readonly>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const changeSpy = await toggle.el.spyOnEvent('dsChange')

    await toggle.nativeInput.focus()
    await page.keyboard.press('Space')

    await toggle.assertToBeUnchecked()
    await expect(toggle.el).toHaveJSProperty('checked', false)
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not change on click when readonly', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" readonly>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const changeSpy = await toggle.el.spyOnEvent('dsChange')

    await toggle.nativeInput.click()
    await toggle.el.locator('#slot').click()

    await toggle.assertToBeUnchecked()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not dispatch click or input events to host listeners when readonly', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" readonly>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    await toggle.el.evaluate((el: HTMLElement) => {
      const w = window as unknown as { hostEvents: string[] }
      w.hostEvents = []
      el.addEventListener('click', () => w.hostEvents.push('click'))
      el.addEventListener('input', () => w.hostEvents.push('input'))
    })

    await toggle.nativeInput.click()
    await toggle.el.locator('#slot').click()
    await toggle.nativeInput.focus()
    await page.keyboard.press('Space')

    expect(await page.evaluate(() => (window as unknown as { hostEvents: string[] }).hostEvents)).toEqual([])
    await toggle.assertToBeUnchecked()
    await expect(toggle.el).toHaveJSProperty('checked', false)
  })

  test('should fire dsFocus and dsBlur when readonly', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" readonly>Toggle</ds-toggle><button data-testid="outside">Outside</button>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const focusSpy = await toggle.el.spyOnEvent('dsFocus')
    const blurSpy = await toggle.el.spyOnEvent('dsBlur')

    await toggle.nativeInput.focus()
    await page.getByTestId('outside').focus()

    await expect(focusSpy).toHaveReceivedEventTimes(1)
    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })

  test('should not block form validity when readonly, required and unchecked', async ({ page }) => {
    await page.mount(`<form><ds-toggle name="field" required readonly>Toggle</ds-toggle></form>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.nativeInput).toHaveJSProperty('required', false)
    expect(await page.locator('form').evaluate((f: HTMLFormElement) => f.checkValidity())).toBe(true)
  })

  test('should apply is-readonly instead of is-disabled', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" readonly>Toggle</ds-toggle>`)
    const host = page.locator('ds-toggle')

    await expect(host).toHaveClass(/is-readonly/)
    await expect(host).not.toHaveClass(/is-disabled/)
  })

  test('should not change value or fire dsChange when readonly', async ({ page }) => {
    await page.mount(`<form><ds-toggle name="field" value="yes" checked readonly>Toggle</ds-toggle></form>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const changeSpy = await toggle.el.spyOnEvent('dsChange')

    await toggle.el.click({ force: true })
    await toggle.nativeInput.click({ force: true })

    await toggle.assertToBeChecked()
    await expect(toggle.el).toHaveJSProperty('checked', true)
    await expect(changeSpy).toHaveReceivedEventTimes(0)
    expect(await getFormEntries(page)).toEqual([['field', 'yes']])
  })
})

test.describe('checked', () => {
  test('should reflect checked prop', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" checked>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await toggle.assertToBeChecked()
  })

  test('should be unchecked by default', async ({ page }) => {
    await page.mount(`<ds-toggle value="on">Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await toggle.assertToBeUnchecked()
  })
})

test.describe('form reset', () => {
  test('should reset to initial checked state', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-toggle name="terms" value="accepted">Accept terms</ds-toggle>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await toggle.check()
    await toggle.assertToBeChecked()

    await page.getByTestId('reset').click()
    await toggle.assertToBeUnchecked()
  })
})

test.describe('required attribute', () => {
  test('should treat a bare required attribute as true', async ({ page }) => {
    await page.mount(`<ds-toggle required>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.el).toHaveJSProperty('required', true)
    await expect(toggle.nativeInput).toHaveJSProperty('required', true)
  })

  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-toggle required="false">Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.el).toHaveJSProperty('required', false)
    await expect(toggle.nativeInput).toHaveJSProperty('required', false)
  })
})

test.describe('native form', () => {
  const mount = (page: DsPage) =>
    page.mount(`<form><ds-toggle name="field" value="yes" checked>Toggle</ds-toggle></form>`)

  test('should submit its value only while checked', async ({ page }) => {
    await mount(page)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    expect(await getFormEntries(page)).toEqual([['field', 'yes']])
    await toggle.uncheck()
    expect(await getFormEntries(page)).toEqual([])
    await toggle.check()
    expect(await getFormEntries(page)).toEqual([['field', 'yes']])
  })

  test('should submit after a programmatic checked change', async ({ page }) => {
    await mount(page)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await toggle.el.evaluate((el: HTMLDsToggleElement) => {
      el.checked = false
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should submit its initial state after form.reset()', async ({ page }) => {
    await mount(page)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await toggle.uncheck()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'yes']])
  })
})

test.describe('label prop', () => {
  test('should render the label prop as accessible name', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" label="Notifications"></ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.nativeInput).toHaveAccessibleName('Notifications')
  })

  test('should render the label prop when the host only contains whitespace', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" label="Notifications">
    </ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.nativeInput).toHaveAccessibleName('Notifications')
  })

  test('should prefer slotted content over the label prop', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" label="Notifications">Slotted</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.nativeInput).toHaveAccessibleName('Slotted')
  })
})

test.describe('switch role', () => {
  test('should be exposed as a switch, not a checkbox', async ({ page }) => {
    await page.mount(`<ds-toggle value="on">Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.el.getByRole('switch')).toHaveCount(1)
    await expect(toggle.el.getByRole('checkbox')).toHaveCount(0)
  })

  test('should reflect the initial checked attribute on the switch', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" checked>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.el.getByRole('switch')).toBeChecked()
  })

  test('should reflect checked on the switch after a click, both ways', async ({ page }) => {
    await page.mount(`<ds-toggle value="on">Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const control = toggle.el.getByRole('switch')

    await expect(control).not.toBeChecked()
    await control.click()
    await expect(control).toBeChecked()
    await control.click()
    await expect(control).not.toBeChecked()
  })

  test('should not set aria-checked, the native checked state maps to the switch', async ({ page }) => {
    await page.mount(`<ds-toggle value="on" checked>Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))

    await expect(toggle.nativeInput).not.toHaveAttribute('aria-checked')
  })
})

test.describe('keyboard', () => {
  test('should toggle on Space', async ({ page }) => {
    await page.mount(`<ds-toggle value="on">Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const changeSpy = await toggle.el.spyOnEvent('dsChange')

    await toggle.nativeInput.focus()
    await page.keyboard.press('Space')
    await toggle.assertToBeChecked()
    await page.keyboard.press('Space')
    await toggle.assertToBeUnchecked()

    await expect(changeSpy).toHaveReceivedEventTimes(2)
  })

  test('should not toggle on Enter (native checkbox behavior)', async ({ page }) => {
    await page.mount(`<ds-toggle value="on">Toggle</ds-toggle>`)
    const toggle = new DsToggle(page.locator('ds-toggle'))
    const changeSpy = await toggle.el.spyOnEvent('dsChange')

    await toggle.nativeInput.focus()
    await page.keyboard.press('Enter')
    await toggle.assertToBeUnchecked()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-toggle name="field" value="on" ${attrs}>Toggle</ds-toggle>`, { disabledFieldset })

  test('should make the form invalid when required and empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required and filled', async ({ page }) => {
    await mount(page, 'required checked')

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

  test('should follow the toggle: invalid, valid, invalid again, and invalid after form.reset()', async ({ page }) => {
    await mount(page, 'required')
    const toggle = new DsToggle(page.locator('ds-toggle'))
    expect(await isFormValid(page)).toBe(false)

    await toggle.check()
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(true)

    await toggle.uncheck()
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(false)

    await toggle.check()
    await page.waitForChanges()
    await resetForm(page)
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(false)
  })
})
