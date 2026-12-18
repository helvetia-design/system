import {
  DsInput,
  DsPage,
  DsRadio,
  expect,
  getFormEntries,
  isFormValid,
  mountInForm,
  resetForm,
  test,
} from '@helvetia-design/playwright'

const GROUP = `
  <ds-radio-group name="heroes" label="Label">
    <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
    <ds-radio value="tony-stark">Tony Stark</ds-radio>
    <ds-radio value="black-widow">Black Widow</ds-radio>
  </ds-radio-group>
`

test.describe('dsChange', () => {
  test('should fire dsChange with true when selected', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1">Option 1</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))
    const changeSpy = await radio.el.spyOnEvent('dsChange')

    await radio.select()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(true)
  })
})

test.describe('dsFocus and dsBlur', () => {
  test('should fire dsFocus on focus', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1">Option 1</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))
    const focusSpy = await radio.el.spyOnEvent('dsFocus')

    await radio.nativeInput.focus()

    await expect(focusSpy).toHaveReceivedEventTimes(1)
  })

  test('should fire dsBlur on blur', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1">Option 1</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))
    const blurSpy = await radio.el.spyOnEvent('dsBlur')

    await radio.nativeInput.focus()
    await radio.nativeInput.blur()

    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })
})

test.describe('disabled', () => {
  test('native input should be disabled', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1" disabled>Option 1</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))
    const changeSpy = await radio.el.spyOnEvent('dsChange')

    await radio.el.click({ force: true })
    await radio.nativeInput.click({ force: true })

    await radio.assertToBeDisabled()
    await radio.assertToBeUnchecked()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('readonly', () => {
  test('native input should stay enabled and focusable when readonly', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1" readonly>Option 1</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    await expect(radio.nativeInput).toBeEnabled()
    await expect(radio.nativeInput).not.toHaveAttribute('aria-disabled', /.*/)
    await page.keyboard.press('Tab')
    await expect(radio.nativeInput).toBeFocused()
  })

  test('should not check on click of the input or the label, nor on space', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1" readonly>Option 1</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))
    const changeSpy = await radio.el.spyOnEvent('dsChange')

    await radio.nativeInput.click()
    await radio.el.locator('#slot').click()
    await radio.nativeInput.focus()
    await page.keyboard.press('Space')

    await radio.assertToBeUnchecked()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not look disabled', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1" readonly>Option 1</ds-radio>`)
    const host = page.locator('ds-radio')

    await expect(host).not.toHaveClass(/is-disabled/)
    await expect(host.locator('label')).toHaveCSS('cursor', 'default')
    await expect(host.locator('input')).toHaveCSS('cursor', 'default')
  })

  test('should not give hover feedback', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1" readonly>Option 1</ds-radio>`)
    const label = page.locator('ds-radio').locator('label')
    const input = page.locator('ds-radio').locator('input')
    const style = () =>
      page.evaluate(() => {
        const root = document.querySelector('ds-radio')!.shadowRoot!
        const i = root.querySelector('input')!
        const l = root.querySelector('label')!
        return [getComputedStyle(l).color, getComputedStyle(i).borderColor, getComputedStyle(i).backgroundColor]
      })
    const before = await style()

    await label.hover()
    expect(await style()).toEqual(before)
    await expect(input).toBeVisible()
  })

  test('should expose group readonly semantics on the fieldset', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label" value="steve-rogers" readonly>
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark">Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const fieldset = page.locator('ds-radio-group').locator('fieldset')

    await expect(fieldset).toHaveAttribute('role', 'radiogroup')
    await expect(fieldset).toHaveAttribute('aria-readonly', 'true')
  })

  test('should keep role group and no aria-readonly on an editable radio group', async ({ page }) => {
    await page.mount(GROUP)
    const fieldset = page.locator('ds-radio-group').locator('fieldset')

    await expect(fieldset).toHaveAttribute('role', 'group')
    await expect(fieldset).not.toHaveAttribute('aria-readonly', /.*/)
  })

  test('should keep one tab stop on the checked radio in a readonly group', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label" value="tony-stark" readonly>
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark">Tony Stark</ds-radio>
        <ds-radio value="black-widow">Black Widow</ds-radio>
      </ds-radio-group>
    `)
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await page.keyboard.press('Tab')
    await expect(tony.nativeInput).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('ds-radio[value="steve-rogers"] input')).not.toBeFocused()
    await expect(page.locator('ds-radio[value="black-widow"] input')).not.toBeFocused()
  })

  test('should move focus with arrow keys but never change the value in a readonly group', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label" value="steve-rogers" readonly>
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark">Tony Stark</ds-radio>
        <ds-radio value="black-widow">Black Widow</ds-radio>
      </ds-radio-group>
    `)
    const group = page.locator('ds-radio-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await steve.nativeInput.focus()
    await page.keyboard.press('ArrowDown')
    await expect(tony.nativeInput).toBeFocused()
    await page.keyboard.press('Space')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect(group).toHaveJSProperty('value', 'steve-rogers')
    await steve.assertToBeChecked()
    await tony.assertToBeUnchecked()
  })

  test('should not change the value when a radio of a readonly group is clicked', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label" value="steve-rogers" readonly>
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark">Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const group = page.locator('ds-radio-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await tony.nativeInput.click()
    await tony.el.locator('#slot').click()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect(group).toHaveJSProperty('value', 'steve-rogers')
    await tony.assertToBeUnchecked()
  })

  test('should still submit the value of a readonly group with the form', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-radio-group name="heroes" label="Label" value="tony-stark" readonly>
          <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
          <ds-radio value="tony-stark">Tony Stark</ds-radio>
        </ds-radio-group>
      </form>
    `)

    expect(await getFormEntries(page)).toEqual([['heroes', 'tony-stark']])
  })
})

test.describe('checked', () => {
  test('should reflect checked prop', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1" checked>Option 1</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    await radio.assertToBeChecked()
  })

  test('should be unchecked by default', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1">Option 1</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    await radio.assertToBeUnchecked()
  })
})

test.describe('radio-group', () => {
  test('should fire dsChange with selected value when a radio is clicked', async ({ page }) => {
    await page.mount(GROUP)
    const group = page.locator('ds-radio-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))

    await steve.select()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('steve-rogers')
  })

  test('should update selected value when a different radio is clicked', async ({ page }) => {
    await page.mount(GROUP)
    const group = page.locator('ds-radio-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await steve.select()
    await tony.select()

    await expect(changeSpy).toHaveReceivedEventTimes(2)
    await expect(changeSpy).toHaveReceivedEventDetail('tony-stark')
  })

  test('should pre-select radio matching value prop', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label" value="tony-stark">
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark">Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await steve.assertToBeUnchecked()
    await tony.assertToBeChecked()
  })

  test('should pass disabled down to child radios', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label" disabled>
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark">Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await steve.assertToBeDisabled()
    await tony.assertToBeDisabled()
  })

  test('should keep a radio disabled that is disabled on its own', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label">
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark" disabled>Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const group = page.locator('ds-radio-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await expect(steve.nativeInput).toBeEnabled()
    await tony.assertToBeDisabled()

    await tony.el.dispatchEvent('click')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await tony.assertToBeUnchecked()
  })

  test('should restore the own disabled state of each radio when the group is enabled again', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label">
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark" disabled>Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const group = page.locator('ds-radio-group')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await group.evaluate((el: HTMLDsRadioGroupElement) => (el.disabled = true))
    await page.waitForChanges()
    await steve.assertToBeDisabled()
    await tony.assertToBeDisabled()

    await group.evaluate((el: HTMLDsRadioGroupElement) => (el.disabled = false))
    await page.waitForChanges()
    await expect(steve.nativeInput).toBeEnabled()
    await tony.assertToBeDisabled()
  })

  test('should navigate with arrow keys', async ({ page }) => {
    await page.mount(GROUP)
    const group = page.locator('ds-radio-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))

    await steve.nativeInput.focus()
    await page.keyboard.press('ArrowDown')

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('tony-stark')
  })

  test('should move focus onto a readonly radio on arrow key navigation without selecting it', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label">
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark" readonly>Tony Stark</ds-radio>
        <ds-radio value="black-widow">Black Widow</ds-radio>
      </ds-radio-group>
    `)
    const group = page.locator('ds-radio-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await steve.nativeInput.focus()
    await page.keyboard.press('ArrowDown')

    await expect(tony.nativeInput).toBeFocused()
    await tony.assertToBeUnchecked()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should keep a radio readonly that is readonly on its own', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label">
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark" readonly>Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const group = page.locator('ds-radio-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await expect(steve.nativeInput).toBeEnabled()
    await expect(tony.nativeInput).toBeEnabled()

    await tony.el.dispatchEvent('click')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await tony.assertToBeUnchecked()
  })

  test('should restore the own readonly state of each radio when the group is editable again', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label" readonly>
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark" readonly>Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const group = page.locator('ds-radio-group')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))

    await expect(steve.el.locator('label')).toHaveCSS('cursor', 'default')
    await expect(tony.el.locator('label')).toHaveCSS('cursor', 'default')

    await group.evaluate((el: HTMLDsRadioGroupElement) => (el.readonly = false))
    await page.waitForChanges()
    await expect(steve.el.locator('label')).toHaveCSS('cursor', 'pointer')
    await expect(tony.el.locator('label')).toHaveCSS('cursor', 'default')
  })

  test('should prevent page scrolling on arrow keys', async ({ page }) => {
    await page.mount(GROUP)
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))

    const defaultPrevented = await steve.nativeInput.evaluate(el => {
      const ev = new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true, composed: true, cancelable: true })
      el.dispatchEvent(ev)
      return ev.defaultPrevented
    })

    expect(defaultPrevented).toBe(true)
  })

  test('should not change the value via keyboard when readonly', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label" value="steve-rogers" readonly>
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark">Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const group = page.locator('ds-radio-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = page.locator('ds-radio[value="steve-rogers"]')
    const tony = page.locator('ds-radio[value="tony-stark"]')

    await steve.dispatchEvent('keydown', { code: 'ArrowDown', bubbles: true })
    await tony.dispatchEvent('keydown', { code: 'Space', bubbles: true })

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect(group).toHaveJSProperty('value', 'steve-rogers')
  })

  test('should select the focused radio on space when allowEmptySelection and value is null', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label" allow-empty-selection>
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-radio value="tony-stark">Tony Stark</ds-radio>
      </ds-radio-group>
    `)
    const group = page.locator('ds-radio-group')
    await group.evaluate((el: HTMLDsRadioGroupElement) => (el.value = null))
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))

    await steve.nativeInput.focus()
    await page.keyboard.press('Space')

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('steve-rogers')

    await page.keyboard.press('Space')

    await expect(changeSpy).toHaveReceivedEventTimes(2)
    await expect(group).toHaveJSProperty('value', undefined)
  })

  test('should fire dsBlur once focus leaves the group entirely', async ({ page }) => {
    await page.mount(`${GROUP}<button data-testid="outside">Outside</button>`)
    const group = page.locator('ds-radio-group')
    const blurSpy = await group.spyOnEvent('dsBlur')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))

    await steve.nativeInput.focus()
    await page.getByTestId('outside').focus()

    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })

  test('should not fire dsBlur when focus moves between sibling radios', async ({ page }) => {
    await page.mount(GROUP)
    const group = page.locator('ds-radio-group')
    const blurSpy = await group.spyOnEvent('dsBlur')
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))

    await steve.nativeInput.focus()
    await page.keyboard.press('ArrowDown')

    await expect(blurSpy).toHaveReceivedEventTimes(0)
  })

  test('should fire dsFocus once when focus enters the group', async ({ page }) => {
    await page.mount(`<button data-testid="before">Before</button>${GROUP}<button data-testid="after">After</button>`)
    const group = page.locator('ds-radio-group')
    const focusSpy = await group.spyOnEvent('dsFocus')

    await page.getByTestId('before').focus()
    await page.keyboard.press('Tab')
    await expect(focusSpy).toHaveReceivedEventTimes(1)

    await page.keyboard.press('ArrowDown')
    await expect(new DsRadio(page.locator('ds-radio[value="tony-stark"]')).nativeInput).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(new DsRadio(page.locator('ds-radio[value="black-widow"]')).nativeInput).toBeFocused()
    await expect(focusSpy).toHaveReceivedEventTimes(1)

    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(focusSpy).toHaveReceivedEventTimes(2)
  })

  test('should not swallow dsChange of a nested non-radio control', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label">
        <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
        <ds-input label="Other"></ds-input>
      </ds-radio-group>
    `)
    const changeSpy = await page.spyOnEvent('dsChange')
    const input = new DsInput(page.locator('ds-input'))
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))

    await input.fill('Peter')
    await input.blur()
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('Peter')

    await steve.select()
    await expect(changeSpy).toHaveReceivedEventTimes(2)
    await expect(changeSpy).toHaveReceivedEventDetail('steve-rogers')
  })

  test('should reset to initial value on form reset', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-radio-group name="heroes" label="Label" value="steve-rogers">
          <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
          <ds-radio value="tony-stark">Tony Stark</ds-radio>
        </ds-radio-group>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const tony = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))

    await tony.select()
    await tony.assertToBeChecked()

    await page.getByTestId('reset').click()
    await steve.assertToBeChecked()
    await tony.assertToBeUnchecked()
  })
})

test.describe('required attribute', () => {
  test('should treat a bare required attribute as true', async ({ page }) => {
    await page.mount(`<ds-radio required value="a">Label</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    await expect(radio.el).toHaveJSProperty('required', true)
    await expect(radio.nativeInput).toHaveJSProperty('required', true)
  })

  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-radio required="false" value="a">Label</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    await expect(radio.el).toHaveJSProperty('required', false)
    await expect(radio.nativeInput).toHaveJSProperty('required', false)
  })

  test('should treat required="false" on the group as false', async ({ page }) => {
    await page.mount(
      `<ds-radio-group name="heroes" label="Label" required="false"><ds-radio value="a">A</ds-radio></ds-radio-group>`,
    )

    await expect(page.locator('ds-radio-group')).toHaveJSProperty('required', false)
  })
})

test.describe('native form', () => {
  const mount = (page: DsPage, attributes = '') =>
    page.mount(`
      <form>
        <ds-radio-group ${attributes} name="heroes" label="Label" value="steve-rogers">
          <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
          <ds-radio value="tony-stark">Tony Stark</ds-radio>
          <ds-radio value="black-widow">Black Widow</ds-radio>
        </ds-radio-group>
      </form>
    `)

  test('should submit exactly one entry under the group name', async ({ page }) => {
    await mount(page)

    expect(await getFormEntries(page)).toEqual([['heroes', 'steve-rogers']])
  })

  test('should submit the selected radio after user input', async ({ page }) => {
    await mount(page)

    await new DsRadio(page.locator('ds-radio >> nth=1')).select()

    expect(await getFormEntries(page)).toEqual([['heroes', 'tony-stark']])
  })

  test('should submit after a programmatic value change', async ({ page }) => {
    await mount(page)

    await page.locator('ds-radio-group').evaluate((el: HTMLDsRadioGroupElement) => {
      el.value = 'black-widow'
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['heroes', 'black-widow']])
  })

  test('should submit no entry after deselecting with allowEmptySelection', async ({ page }) => {
    await mount(page, 'allow-empty-selection')

    await new DsRadio(page.locator('ds-radio >> nth=0')).select()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should submit no entry after a programmatic value = undefined', async ({ page }) => {
    await mount(page)

    await page.locator('ds-radio-group').evaluate((el: HTMLDsRadioGroupElement) => {
      el.value = undefined
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should not submit its value when the group is disabled as property', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-radio-group name="heroes" label="Label" value="tony-stark">
          <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
          <ds-radio value="tony-stark">Tony Stark</ds-radio>
        </ds-radio-group>
      </form>
    `)
    const group = page.locator('ds-radio-group')
    expect(await getFormEntries(page)).toEqual([['heroes', 'tony-stark']])

    await group.evaluate((el: HTMLDsRadioGroupElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(`
      <form>
        <fieldset disabled>
          <ds-radio-group name="heroes" label="Label" value="tony-stark">
            <ds-radio value="steve-rogers">Steve Rogers</ds-radio>
            <ds-radio value="tony-stark">Tony Stark</ds-radio>
          </ds-radio-group>
        </fieldset>
      </form>
    `)
    const steve = new DsRadio(page.locator('ds-radio[value="steve-rogers"]'))

    await steve.assertToBeDisabled()
    expect(await getFormEntries(page)).toEqual([])

    await page.locator('form > fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    await expect(steve.nativeInput).toBeEnabled()
    expect(await getFormEntries(page)).toEqual([['heroes', 'tony-stark']])
  })

  test('standalone radio should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-radio name="hero" value="steve-rogers" checked>Steve Rogers</ds-radio></form>`)
    const radio = new DsRadio(page.locator('ds-radio'))
    expect(await getFormEntries(page)).toEqual([['hero', 'steve-rogers']])

    await radio.el.evaluate((el: HTMLDsRadioElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('standalone radio should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-radio name="hero" value="steve-rogers" checked>Steve Rogers</ds-radio></fieldset></form>`,
    )
    const radio = new DsRadio(page.locator('ds-radio'))

    await radio.assertToBeDisabled()
    expect(await getFormEntries(page)).toEqual([])

    await page.locator('form > fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['hero', 'steve-rogers']])
  })

  test('standalone radio should submit its value only while checked', async ({ page }) => {
    await page.mount(`<form><ds-radio name="hero" value="steve-rogers">Steve Rogers</ds-radio></form>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    expect(await getFormEntries(page)).toEqual([])
    await radio.select()
    expect(await getFormEntries(page)).toEqual([['hero', 'steve-rogers']])
  })

  test('standalone radio should submit no entry after a programmatic checked = false', async ({ page }) => {
    await page.mount(`<form><ds-radio name="hero" value="steve-rogers" checked>Steve Rogers</ds-radio></form>`)

    expect(await getFormEntries(page)).toEqual([['hero', 'steve-rogers']])
    await page.locator('ds-radio').evaluate((el: HTMLDsRadioElement) => {
      el.checked = false
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('standalone radio should submit its new value after a programmatic value change while checked', async ({
    page,
  }) => {
    await page.mount(`<form><ds-radio name="hero" value="steve-rogers" checked>Steve Rogers</ds-radio></form>`)

    await page.locator('ds-radio').evaluate((el: HTMLDsRadioElement) => {
      el.value = 'tony-stark'
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['hero', 'tony-stark']])
  })

  test('should submit the initial value after form.reset()', async ({ page }) => {
    await mount(page)

    await new DsRadio(page.locator('ds-radio >> nth=1')).select()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['heroes', 'steve-rogers']])
  })
})

test.describe('label prop', () => {
  test('should render the label prop as accessible name', async ({ page }) => {
    await page.mount(`<ds-radio value="a" label="Option A"></ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    await expect(radio.nativeInput).toHaveAccessibleName('Option A')
  })

  test('should render the label prop when the host only contains whitespace', async ({ page }) => {
    await page.mount(`<ds-radio value="a" label="Option A">
    </ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    await expect(radio.nativeInput).toHaveAccessibleName('Option A')
  })

  test('should prefer slotted content over the label prop', async ({ page }) => {
    await page.mount(`<ds-radio value="a" label="Option A">Slotted</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    await expect(radio.nativeInput).toHaveAccessibleName('Slotted')
  })
})

test.describe('colsMd / colsLg', () => {
  const mountTiles = async (page: DsPage, attrs: string) => {
    await page.mount(`
      <div style="width: 100%">
        <ds-radio-group label="Label" tile ${attrs}>
          <ds-radio value="1">One</ds-radio>
          <ds-radio value="2">Two</ds-radio>
          <ds-radio value="3">Three</ds-radio>
        </ds-radio-group>
      </div>
    `)
  }
  const ratio = (page: DsPage) =>
    page.locator('ds-radio >> nth=0').evaluate((el: HTMLElement) => {
      const parent = el.parentElement as HTMLElement
      return Math.round((el.getBoundingClientRect().width / parent.getBoundingClientRect().width) * 100)
    })

  test('cols-md applies from 768px', async ({ page }) => {
    await mountTiles(page, 'cols-md="2"')
    await page.setViewportSize({ width: 767, height: 800 })
    expect(await ratio(page)).toBeGreaterThan(90)
    await page.setViewportSize({ width: 768, height: 800 })
    expect(await ratio(page)).toBeLessThan(52)
  })

  test('cols-lg applies from 1024px on top of cols-md', async ({ page }) => {
    await mountTiles(page, 'cols-md="2" cols-lg="3"')
    await page.setViewportSize({ width: 1023, height: 800 })
    expect(await ratio(page)).toBeLessThan(52)
    expect(await ratio(page)).toBeGreaterThan(45)
    await page.setViewportSize({ width: 1024, height: 800 })
    expect(await ratio(page)).toBeLessThan(35)
  })

  test('standalone tile maps cols-md / cols-lg to host classes', async ({ page }) => {
    await page.mount(`<ds-radio tile cols-md="2" cols-lg="3" value="1">One</ds-radio>`)
    const el = page.locator('ds-radio')
    await expect(el).toHaveClass(/has-cols-2-md/)
    await expect(el).toHaveClass(/has-cols-3-lg/)
  })
})

test.describe('links in the label', () => {
  test('radio should follow a link when nested content inside the link is clicked', async ({ page }) => {
    await page.mount(`<ds-radio value="a">I accept the <a href="#terms"><strong>terms</strong></a></ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))
    const changeSpy = await radio.el.spyOnEvent('dsChange')

    await page.locator('ds-radio strong').click()

    expect(await page.evaluate(() => location.hash)).toBe('#terms')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('radio-group should follow a link when nested content inside the link is clicked', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="terms" label="Label">
        <ds-radio value="a">I accept the <a href="#terms"><strong>terms</strong></a></ds-radio>
        <ds-radio value="b">Decline</ds-radio>
      </ds-radio-group>
    `)
    const changeSpy = await page.locator('ds-radio-group').spyOnEvent('dsChange')

    await page.locator('ds-radio strong').click()

    expect(await page.evaluate(() => location.hash)).toBe('#terms')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('radio should not be selected when a slotted button is clicked', async ({ page }) => {
    await page.mount(`<ds-radio value="a">A <button type="button">btn</button></ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))
    const changeSpy = await radio.el.spyOnEvent('dsChange')

    await page.locator('ds-radio button').click()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await radio.assertToBeUnchecked()
  })

  test('radio-group should not select when a slotted button is clicked', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="g" label="Label">
        <ds-radio value="a">A <button type="button">btn</button></ds-radio>
        <ds-radio value="b">B</ds-radio>
      </ds-radio-group>
    `)
    const changeSpy = await page.locator('ds-radio-group').spyOnEvent('dsChange')

    await page.locator('ds-radio button').click()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await new DsRadio(page.locator('ds-radio[value="a"]')).assertToBeUnchecked()
  })

  test('radio-group should follow a link inside a slotted hint without selecting', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="g" label="Label">
        <ds-radio value="a">A<span slot="hint"><a href="#more">more</a></span></ds-radio>
        <ds-radio value="b">B</ds-radio>
      </ds-radio-group>
    `)
    const changeSpy = await page.locator('ds-radio-group').spyOnEvent('dsChange')

    await page.locator('a[href="#more"]').click()

    expect(await page.evaluate(() => location.hash)).toBe('#more')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await new DsRadio(page.locator('ds-radio[value="a"]')).assertToBeUnchecked()
  })
})

test.describe('slotted hint in radio-group', () => {
  const HINT_GROUP = `
    <ds-radio-group name="heroes" label="Label">
      <ds-radio value="a">A<button type="button" slot="hint">Info</button></ds-radio>
      <ds-radio value="b">B</ds-radio>
    </ds-radio-group>
  `

  test('should not select the radio when its hint is clicked', async ({ page }) => {
    await page.mount(HINT_GROUP)
    const changeSpy = await page.locator('ds-radio-group').spyOnEvent('dsChange')

    await page.locator('button[slot="hint"]').click()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await new DsRadio(page.locator('ds-radio[value="a"]')).assertToBeUnchecked()
  })

  test('should not change the value on arrow keys or Space when the hint is focused', async ({ page }) => {
    await page.mount(HINT_GROUP)
    const changeSpy = await page.locator('ds-radio-group').spyOnEvent('dsChange')

    await page.locator('button[slot="hint"]').focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Space')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not change the value when a ds-hint is clicked or used with the keyboard', async ({ page }) => {
    await page.mount(`
      <ds-radio-group name="heroes" label="Label">
        <ds-radio value="a">A<ds-hint slot="hint">Hint</ds-hint></ds-radio>
        <ds-radio value="b">B</ds-radio>
      </ds-radio-group>
    `)
    const changeSpy = await page.locator('ds-radio-group').spyOnEvent('dsChange')
    const trigger = page.locator('ds-hint button').first()

    await trigger.click()
    await trigger.focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Space')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await new DsRadio(page.locator('ds-radio[value="a"]')).assertToBeUnchecked()
  })

  test('should still move the selection with arrow keys from the native input', async ({ page }) => {
    await page.mount(HINT_GROUP)
    const a = new DsRadio(page.locator('ds-radio[value="a"]'))
    const b = new DsRadio(page.locator('ds-radio[value="b"]'))

    await a.select()
    await a.nativeInput.focus()
    await page.keyboard.press('ArrowDown')

    await b.assertToBeChecked()
  })
})

test.describe('host accessibility semantics', () => {
  test('should not put aria-checked, aria-disabled or aria-invalid on the role-less host', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1" checked disabled invalid>Option 1</ds-radio>`)
    const host = page.locator('ds-radio')

    await expect(host).not.toHaveAttribute('aria-checked', /.*/)
    await expect(host).not.toHaveAttribute('aria-disabled', /.*/)
    await expect(host).not.toHaveAttribute('aria-invalid', /.*/)
  })

  test('should keep the state on the native input', async ({ page }) => {
    await page.mount(`<ds-radio value="option-1" checked invalid>Option 1</ds-radio>`)
    const radio = new DsRadio(page.locator('ds-radio'))

    await expect(radio.nativeInput).toBeChecked()
    await expect(radio.nativeInput).toHaveAttribute('aria-invalid', 'true')
  })
})

test.describe('tile gutter', () => {
  test('should use the tile gutter token as the container gap', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.mount(`
      <style>:root { --ds-radio-tile-gutter: 40px; }</style>
      <ds-radio-group tile cols="2" label="Label">
        <ds-radio value="a">A</ds-radio>
        <ds-radio value="b">B</ds-radio>
      </ds-radio-group>
    `)
    const gap = await page
      .locator('ds-radio-group')
      .locator('#container')
      .evaluate(el => getComputedStyle(el).columnGap)

    expect(gap).toBe('40px')
  })
})

test.describe('tile color in disabled and invalid state', () => {
  for (const state of ['disabled', 'invalid']) {
    test(`should ignore tile-color on a checked ${state} tile`, async ({ page }) => {
      await page.mount(`
        <ds-radio id="base" tile checked ${state} value="a">A</ds-radio>
        <ds-radio id="purple" tile tile-color="purple" checked ${state} value="b">B</ds-radio>
        <ds-radio id="hidden" tile hide-trigger checked ${state} value="c">C</ds-radio>
      `)
      const background = (id: string) =>
        page
          .locator(`#${id}`)
          .locator('label')
          .evaluate(el => getComputedStyle(el).backgroundColor)

      const base = await background('base')
      expect(await background('purple')).toBe(base)
      expect(await background('hidden')).toBe(base)

      await page.locator('#base').locator('label').hover({ force: true })
      const baseHover = await background('base')
      await page.locator('#purple').locator('label').hover({ force: true })
      expect(await background('purple')).toBe(baseHover)
    })
  }
})

test.describe('tile hint reserve', () => {
  test('should reserve inline-end space for the hint so the label does not run under it', async ({ page }) => {
    await page.mount(`
      <div style="width: 240px">
        <ds-radio id="plain" tile value="a">A reasonably long label that wraps onto several lines</ds-radio>
        <ds-radio id="hinted" tile value="b">A reasonably long label that wraps onto several lines<ds-hint slot="hint">Hint</ds-hint></ds-radio>
      </div>
    `)
    const labelWidth = (id: string) =>
      page
        .locator(`#${id}`)
        .locator('#slot')
        .evaluate(el => {
          const style = getComputedStyle(el)
          return el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        })

    // hint trigger (24px) + radio gap (0.5rem)
    expect((await labelWidth('plain')) - (await labelWidth('hinted'))).toBe(32)
  })
})

test.describe('group listener', () => {
  const spyOnGroupListeners = (page: DsPage) =>
    page.evaluate(() => {
      const calls: string[] = []
      document.querySelectorAll('ds-radio-group').forEach(group => {
        const add = group.addEventListener.bind(group)
        const remove = group.removeEventListener.bind(group)
        group.addEventListener = ((type: string, ...rest: any[]) => {
          if (type === 'dsChange') calls.push(`add:${group.id}`)
          return (add as any)(type, ...rest)
        }) as typeof group.addEventListener
        group.removeEventListener = ((type: string, ...rest: any[]) => {
          if (type === 'dsChange') calls.push(`remove:${group.id}`)
          return (remove as any)(type, ...rest)
        }) as typeof group.removeEventListener
      })
      ;(window as any).__groupCalls = calls
    })

  const groupCalls = (page: DsPage) => page.evaluate(() => (window as any).__groupCalls as string[])

  test('should remove the dsChange listener from the group when a radio is removed', async ({ page }) => {
    await page.mount(`
      <ds-radio-group id="a" name="a" label="Label">
        <ds-radio value="one">One</ds-radio>
        <ds-radio value="two">Two</ds-radio>
      </ds-radio-group>
    `)
    await spyOnGroupListeners(page)

    await page.evaluate(() => document.querySelector('ds-radio[value="two"]')!.remove())
    await page.waitForChanges()

    expect(await groupCalls(page)).toEqual(['remove:a'])
  })

  test('should register on the new group when a radio moves between groups', async ({ page }) => {
    await page.mount(`
      <ds-radio-group id="a" name="a" label="Label">
        <ds-radio value="one">One</ds-radio>
      </ds-radio-group>
      <ds-radio-group id="b" name="b" label="Label"></ds-radio-group>
    `)
    await spyOnGroupListeners(page)

    await page.evaluate(() => document.querySelector('#b')!.appendChild(document.querySelector('ds-radio')!))
    await page.waitForChanges()

    expect(await groupCalls(page)).toEqual(['remove:a', 'add:b'])
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-radio name="field" value="on" ${attrs}>Radio</ds-radio>`, { disabledFieldset })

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
})

test.describe('native validation (group)', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(
      page,
      `<ds-radio-group name="field" label="Label" ${attrs}><ds-radio value="steve-rogers">Steve Rogers</ds-radio><ds-radio value="tony-stark">Tony Stark</ds-radio></ds-radio-group>`,
      { disabledFieldset },
    )

  test('should make the form invalid when required and empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required and filled', async ({ page }) => {
    await mount(page, 'required value="tony-stark"')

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

  test('should keep the form valid when required and every radio is disabled', async ({ page }) => {
    await page.mount(`<form><ds-radio-group name="field" label="Label" required>
      <ds-radio value="a" disabled>A</ds-radio>
      <ds-radio value="b" disabled>B</ds-radio>
    </ds-radio-group></form>`)

    expect(await isFormValid(page)).toBe(true)
  })

  test('should follow the selection: invalid, valid, invalid again, and invalid after form.reset()', async ({
    page,
  }) => {
    await mount(page, 'required')
    const radio = new DsRadio(page.locator('ds-radio[value="tony-stark"]'))
    expect(await isFormValid(page)).toBe(false)

    await radio.select()
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(true)

    await page.locator('ds-radio-group').evaluate((el: HTMLDsRadioGroupElement) => (el.value = undefined))
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(false)

    await radio.select()
    await page.waitForChanges()
    await resetForm(page)
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(false)
  })

  test('should refresh the anchor when radios are added to an empty group', async ({ page }) => {
    await page.mount(`<form><ds-radio-group name="field" label="Label" required></ds-radio-group></form>`)
    await page.locator('ds-radio-group').evaluate(group => {
      group.innerHTML = '<ds-radio value="a">A</ds-radio>'
    })
    await page.waitForChanges()

    const activeValue = await page.evaluate(() => {
      ;(document.querySelector('form') as HTMLFormElement).reportValidity()
      return (document.activeElement as HTMLDsRadioElement | null)?.value
    })

    expect(activeValue).toBe('a')
  })
})

test.describe('native validation (group anchor)', () => {
  test('should focus the first enabled radio when the form is reported invalid', async ({ page }) => {
    await page.mount(`<form>
      <ds-radio-group name="heroes" label="Label" required>
        <ds-radio value="steve-rogers" disabled>Steve Rogers</ds-radio>
        <ds-radio value="tony-stark">Tony Stark</ds-radio>
      </ds-radio-group>
    </form>`)

    const activeValue = await page.evaluate(() => {
      ;(document.querySelector('form') as HTMLFormElement).reportValidity()
      return (document.activeElement as HTMLDsRadioElement | null)?.value
    })

    expect(activeValue).toBe('tony-stark')
  })
})
