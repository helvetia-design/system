import {
  DsCheckbox,
  DsInput,
  DsPage,
  expect,
  getFormEntries,
  isFormValid,
  mountInForm,
  resetForm,
  test,
} from '@helvetia-design/playwright'

const GROUP = `
  <ds-checkbox-group control name="heroes" label="Label">
    <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
    <ds-checkbox value="tony-stark">Tony Stark</ds-checkbox>
    <ds-checkbox value="black-widow">Black Widow</ds-checkbox>
  </ds-checkbox-group>
`

test.describe('dsChange', () => {
  test('should fire dsChange with true when checked', async ({ page }) => {
    await page.mount(`<ds-checkbox value="on">Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const changeSpy = await checkbox.el.spyOnEvent('dsChange')

    await checkbox.check()

    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(true)
  })

  test('should fire dsChange with false when unchecked', async ({ page }) => {
    await page.mount(`<ds-checkbox value="on" checked>Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const changeSpy = await checkbox.el.spyOnEvent('dsChange')

    await checkbox.uncheck()

    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(false)
  })
})

test.describe('form value', () => {
  test('should submit "on" when the value attribute is removed', async ({ page }) => {
    await page.mount(`<form><ds-checkbox name="terms" value="accepted" checked>Accept terms</ds-checkbox></form>`)

    await page.locator('ds-checkbox').evaluate((el: HTMLDsCheckboxElement) => el.removeAttribute('value'))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['terms', 'on']])
  })
})

test.describe('dsFocus and dsBlur', () => {
  test('should fire dsFocus on focus', async ({ page }) => {
    await page.mount(`<ds-checkbox value="on">Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const focusSpy = await checkbox.el.spyOnEvent('dsFocus')

    await checkbox.nativeInput.focus()

    expect(focusSpy).toHaveReceivedEventTimes(1)
  })

  test('should fire dsBlur on blur', async ({ page }) => {
    await page.mount(`<ds-checkbox value="on">Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const blurSpy = await checkbox.el.spyOnEvent('dsBlur')

    await checkbox.nativeInput.focus()
    await checkbox.nativeInput.blur()

    expect(blurSpy).toHaveReceivedEventTimes(1)
  })
})

test.describe('disabled', () => {
  test('native input should be disabled', async ({ page }) => {
    await page.mount(`<ds-checkbox value="on" disabled>Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const changeSpy = await checkbox.el.spyOnEvent('dsChange')

    await checkbox.assertToBeDisabled()
    expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not fire dsFocus or dsBlur when focus and blur events reach a disabled native input', async ({
    page,
  }) => {
    await page.mount(`<ds-checkbox value="on" disabled>Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const focusSpy = await checkbox.el.spyOnEvent('dsFocus')
    const blurSpy = await checkbox.el.spyOnEvent('dsBlur')

    await checkbox.nativeInput.dispatchEvent('focus')
    await checkbox.nativeInput.dispatchEvent('blur')
    await page.waitForChanges()

    expect(focusSpy).toHaveReceivedEventTimes(0)
    expect(blurSpy).toHaveReceivedEventTimes(0)
  })

  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-checkbox name="terms" value="accepted" checked>Accept terms</ds-checkbox></form>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    expect(await getFormEntries(page)).toContainEqual(['terms', expect.anything()])

    await checkbox.el.evaluate((el: HTMLDsCheckboxElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).not.toContainEqual(['terms', expect.anything()])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-checkbox name="terms" value="accepted" checked>Accept terms</ds-checkbox></fieldset></form>`,
    )
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await checkbox.assertToBeDisabled()
    expect(await getFormEntries(page)).not.toContainEqual(['terms', expect.anything()])

    await page.locator('form > fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toContainEqual(['terms', expect.anything()])
  })
})

test.describe('readonly', () => {
  test('native input should be disabled when readonly', async ({ page }) => {
    await page.mount(`<ds-checkbox value="on" readonly>Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await checkbox.assertToBeDisabled()
  })

  test('should not fire dsFocus or dsBlur when focus and blur events reach a readonly native input', async ({
    page,
  }) => {
    await page.mount(`<ds-checkbox value="on" readonly>Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const focusSpy = await checkbox.el.spyOnEvent('dsFocus')
    const blurSpy = await checkbox.el.spyOnEvent('dsBlur')

    await checkbox.nativeInput.dispatchEvent('focus')
    await checkbox.nativeInput.dispatchEvent('blur')
    await page.waitForChanges()

    expect(focusSpy).toHaveReceivedEventTimes(0)
    expect(blurSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('checked', () => {
  test('should reflect checked prop', async ({ page }) => {
    await page.mount(`<ds-checkbox value="on" checked>Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await checkbox.assertToBeChecked()
  })

  test('should be unchecked by default', async ({ page }) => {
    await page.mount(`<ds-checkbox value="on">Checkbox</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await checkbox.assertToBeUnchecked()
  })
})

test.describe('form reset', () => {
  test('should reset to initial unchecked state', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-checkbox name="terms" value="accepted">Accept terms</ds-checkbox>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await checkbox.check()
    await checkbox.assertToBeChecked()

    await page.getByTestId('reset').click()
    await checkbox.assertToBeUnchecked()
  })
})

test.describe('checkbox-group', () => {
  test('should fire dsChange with selected values array when a checkbox is checked', async ({ page }) => {
    await page.mount(GROUP)
    const group = page.locator('ds-checkbox-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))

    await steve.check()

    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(['steve-rogers'])
  })

  test('should accumulate values when multiple checkboxes are checked', async ({ page }) => {
    await page.mount(GROUP)
    const group = page.locator('ds-checkbox-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))
    const tony = new DsCheckbox(page.locator('ds-checkbox[value="tony-stark"]'))

    await steve.check()
    await tony.check()

    expect(changeSpy).toHaveReceivedEventTimes(2)
    expect(changeSpy).toHaveReceivedEventDetail(['steve-rogers', 'tony-stark'])
  })

  test('should remove value from array when a checkbox is unchecked', async ({ page }) => {
    await page.mount(`
      <ds-checkbox-group control name="heroes" label="Label" value='steve-rogers,tony-stark'>
        <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
        <ds-checkbox value="tony-stark">Tony Stark</ds-checkbox>
      </ds-checkbox-group>
    `)
    const group = page.locator('ds-checkbox-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))

    await steve.uncheck()

    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail(['tony-stark'])
  })

  test('should pass disabled down to child checkboxes', async ({ page }) => {
    await page.mount(`
      <ds-checkbox-group control name="heroes" label="Label" disabled>
        <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
        <ds-checkbox value="tony-stark">Tony Stark</ds-checkbox>
      </ds-checkbox-group>
    `)
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))
    const tony = new DsCheckbox(page.locator('ds-checkbox[value="tony-stark"]'))

    await steve.assertToBeDisabled()
    await tony.assertToBeDisabled()
  })

  test('should keep a checkbox disabled that is disabled on its own', async ({ page }) => {
    await page.mount(`
      <ds-checkbox-group control name="heroes" label="Label">
        <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
        <ds-checkbox value="tony-stark" disabled>Tony Stark</ds-checkbox>
      </ds-checkbox-group>
    `)
    const group = page.locator('ds-checkbox-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))
    const tony = new DsCheckbox(page.locator('ds-checkbox[value="tony-stark"]'))

    await expect(steve.nativeInput).toBeEnabled()
    await tony.assertToBeDisabled()

    await tony.el.dispatchEvent('click')

    expect(changeSpy).toHaveReceivedEventTimes(0)
    await tony.assertToBeUnchecked()
  })

  test('should restore the own disabled state of each checkbox when the group is enabled again', async ({ page }) => {
    await page.mount(`
      <ds-checkbox-group control name="heroes" label="Label">
        <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
        <ds-checkbox value="tony-stark" disabled>Tony Stark</ds-checkbox>
      </ds-checkbox-group>
    `)
    const group = page.locator('ds-checkbox-group')
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))
    const tony = new DsCheckbox(page.locator('ds-checkbox[value="tony-stark"]'))

    await group.evaluate((el: HTMLDsCheckboxGroupElement) => (el.disabled = true))
    await page.waitForChanges()
    await steve.assertToBeDisabled()
    await tony.assertToBeDisabled()

    await group.evaluate((el: HTMLDsCheckboxGroupElement) => (el.disabled = false))
    await page.waitForChanges()
    await expect(steve.nativeInput).toBeEnabled()
    await tony.assertToBeDisabled()
  })

  test('should keep a checkbox readonly that is readonly on its own', async ({ page }) => {
    await page.mount(`
      <ds-checkbox-group control name="heroes" label="Label">
        <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
        <ds-checkbox value="tony-stark" readonly>Tony Stark</ds-checkbox>
      </ds-checkbox-group>
    `)
    const group = page.locator('ds-checkbox-group')
    const changeSpy = await group.spyOnEvent('dsChange')
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))
    const tony = new DsCheckbox(page.locator('ds-checkbox[value="tony-stark"]'))

    await expect(steve.nativeInput).toBeEnabled()
    await tony.assertToBeDisabled()

    await tony.el.dispatchEvent('click')

    expect(changeSpy).toHaveReceivedEventTimes(0)
    await tony.assertToBeUnchecked()
  })

  test('should restore the own readonly state of each checkbox when the group is editable again', async ({ page }) => {
    await page.mount(`
      <ds-checkbox-group control readonly name="heroes" label="Label">
        <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
        <ds-checkbox value="tony-stark" readonly>Tony Stark</ds-checkbox>
      </ds-checkbox-group>
    `)
    const group = page.locator('ds-checkbox-group')
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))
    const tony = new DsCheckbox(page.locator('ds-checkbox[value="tony-stark"]'))

    await steve.assertToBeDisabled()
    await tony.assertToBeDisabled()

    await group.evaluate((el: HTMLDsCheckboxGroupElement) => (el.readonly = false))
    await page.waitForChanges()
    await expect(steve.nativeInput).toBeEnabled()
    await tony.assertToBeDisabled()
  })

  test('should pre-select checkboxes matching value prop', async ({ page }) => {
    await page.mount(`
      <ds-checkbox-group control name="heroes" label="Label" value="tony-stark">
        <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
        <ds-checkbox value="tony-stark">Tony Stark</ds-checkbox>
      </ds-checkbox-group>
    `)
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))
    const tony = new DsCheckbox(page.locator('ds-checkbox[value="tony-stark"]'))

    await steve.assertToBeUnchecked()
    await tony.assertToBeChecked()
  })

  test('should fire dsFocus and dsBlur only when focus enters or leaves the group', async ({ page }) => {
    await page.mount(`<button data-testid="before">Before</button>${GROUP}<button data-testid="after">After</button>`)
    const group = page.locator('ds-checkbox-group')
    const focusSpy = await group.spyOnEvent('dsFocus')
    const blurSpy = await group.spyOnEvent('dsBlur')
    const tony = new DsCheckbox(page.locator('ds-checkbox[value="tony-stark"]'))
    const widow = new DsCheckbox(page.locator('ds-checkbox[value="black-widow"]'))

    await page.getByTestId('before').focus()
    await page.keyboard.press('Tab')
    expect(focusSpy).toHaveReceivedEventTimes(1)

    await page.keyboard.press('Tab')
    await expect(tony.nativeInput).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(widow.nativeInput).toBeFocused()
    expect(focusSpy).toHaveReceivedEventTimes(1)
    expect(blurSpy).toHaveReceivedEventTimes(0)

    await page.keyboard.press('Tab')
    await expect(page.getByTestId('after')).toBeFocused()
    expect(blurSpy).toHaveReceivedEventTimes(1)

    await page.keyboard.press('Shift+Tab')
    await expect(widow.nativeInput).toBeFocused()
    expect(focusSpy).toHaveReceivedEventTimes(2)
  })

  test('should not swallow dsChange of a nested non-checkbox control', async ({ page }) => {
    await page.mount(`
      <ds-checkbox-group control name="heroes" label="Label">
        <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
        <ds-input label="Other"></ds-input>
      </ds-checkbox-group>
    `)
    const changeSpy = await page.spyOnEvent('dsChange')
    const input = new DsInput(page.locator('ds-input'))
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))

    await input.fill('Peter')
    await input.blur()
    expect(changeSpy).toHaveReceivedEventTimes(1)
    expect(changeSpy).toHaveReceivedEventDetail('Peter')
    await expect(page.locator('ds-checkbox-group')).toHaveJSProperty('value', [])

    await steve.check()
    expect(changeSpy).toHaveReceivedEventTimes(2)
    expect(changeSpy).toHaveReceivedEventDetail(['steve-rogers'])
  })
})

test.describe('required attribute', () => {
  test('should treat a bare required attribute as true', async ({ page }) => {
    await page.mount(`<ds-checkbox required>Label</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await expect(checkbox.el).toHaveJSProperty('required', true)
    await expect(checkbox.nativeInput).toHaveJSProperty('required', true)
  })

  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-checkbox required="false">Label</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await expect(checkbox.el).toHaveJSProperty('required', false)
    await expect(checkbox.nativeInput).toHaveJSProperty('required', false)
  })

  test('should treat required="false" on the group as false', async ({ page }) => {
    await page.mount(
      `<ds-checkbox-group control name="heroes" label="Label" required="false"><ds-checkbox value="a">A</ds-checkbox></ds-checkbox-group>`,
    )

    await expect(page.locator('ds-checkbox-group')).toHaveJSProperty('required', false)
  })
})

test.describe('native form', () => {
  const mountCheckbox = (page: DsPage) =>
    page.mount(`<form><ds-checkbox name="field" value="yes" checked>Checkbox</ds-checkbox></form>`)

  const mountGroup = (page: DsPage, attributes: string) =>
    page.mount(`
      <form>
        <ds-checkbox-group ${attributes} name="heroes" label="Label">
          <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
          <ds-checkbox value="tony-stark">Tony Stark</ds-checkbox>
          <ds-checkbox value="black-widow">Black Widow</ds-checkbox>
        </ds-checkbox-group>
      </form>
    `)

  test('checkbox should submit its value only while checked', async ({ page }) => {
    await mountCheckbox(page)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    expect(await getFormEntries(page)).toEqual([['field', 'yes']])
    await checkbox.uncheck()
    expect(await getFormEntries(page)).toEqual([])
    await checkbox.check()
    expect(await getFormEntries(page)).toEqual([['field', 'yes']])
  })

  test('checkbox should submit after a programmatic checked change', async ({ page }) => {
    await mountCheckbox(page)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await checkbox.el.evaluate((el: HTMLDsCheckboxElement) => {
      el.checked = false
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('checkbox should submit after a programmatic checked = true', async ({ page }) => {
    await page.mount(`<form><ds-checkbox name="field" value="yes">Checkbox</ds-checkbox></form>`)

    expect(await getFormEntries(page)).toEqual([])
    await page.locator('ds-checkbox').evaluate((el: HTMLDsCheckboxElement) => {
      el.checked = true
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'yes']])
  })

  test('checkbox should submit the new value after a programmatic value change while checked', async ({ page }) => {
    await mountCheckbox(page)

    await page.locator('ds-checkbox').evaluate((el: HTMLDsCheckboxElement) => {
      el.value = 'no'
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'no']])
  })

  test('checkbox should submit a numeric value as string without a type error', async ({ page }) => {
    const errors: string[] = []
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.mount(`<form></form>`)

    await page.locator('form').evaluate((form: HTMLFormElement) => {
      const checkbox = document.createElement('ds-checkbox')
      checkbox.name = 'field'
      checkbox.value = 1
      checkbox.checked = true
      form.appendChild(checkbox)
    })
    await page.waitForChanges()

    expect(errors.filter(error => error.includes('must be of type'))).toEqual([])
    expect(await getFormEntries(page)).toEqual([['field', '1']])
  })

  test('checkbox should submit its initial state after form.reset()', async ({ page }) => {
    await mountCheckbox(page)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await checkbox.uncheck()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', 'yes']])
  })

  test('checkbox-group should submit one entry per checked option with control', async ({ page }) => {
    await mountGroup(page, 'control value="steve-rogers,tony-stark"')

    expect(await getFormEntries(page)).toEqual([
      ['heroes', 'steve-rogers'],
      ['heroes', 'tony-stark'],
    ])
  })

  test('checkbox-group should not submit checked options while disabled with control', async ({ page }) => {
    await mountGroup(page, 'control value="steve-rogers,tony-stark"')
    const group = page.locator('ds-checkbox-group')

    await group.evaluate((el: HTMLDsCheckboxGroupElement) => (el.disabled = true))
    await page.waitForChanges()
    expect(await getFormEntries(page)).toEqual([])

    await group.evaluate((el: HTMLDsCheckboxGroupElement) => (el.disabled = false))
    await page.waitForChanges()
    expect(await getFormEntries(page)).toEqual([
      ['heroes', 'steve-rogers'],
      ['heroes', 'tony-stark'],
    ])
  })

  test('checkbox-group should not submit checked options inside a disabled fieldset', async ({ page }) => {
    await page.mount(`
      <form>
        <fieldset disabled>
          <ds-checkbox-group control name="heroes" label="Label" value="steve-rogers">
            <ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox>
            <ds-checkbox value="tony-stark">Tony Stark</ds-checkbox>
          </ds-checkbox-group>
        </fieldset>
      </form>
    `)
    const steve = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))

    await steve.assertToBeDisabled()
    expect(await getFormEntries(page)).toEqual([])

    await page.locator('form > fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    await expect(steve.nativeInput).toBeEnabled()
    expect(await getFormEntries(page)).toEqual([['heroes', 'steve-rogers']])
  })

  test('checkbox-group should submit one entry per checked option without control', async ({ page }) => {
    await mountGroup(page, '')
    await page.locator('ds-checkbox[value="steve-rogers"]').evaluate((el: HTMLDsCheckboxElement) => (el.checked = true))
    await page.locator('ds-checkbox[value="tony-stark"]').evaluate((el: HTMLDsCheckboxElement) => (el.checked = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([
      ['heroes', 'steve-rogers'],
      ['heroes', 'tony-stark'],
    ])
  })

  test('checkbox-group should submit one entry per checked option after user input without control', async ({
    page,
  }) => {
    await mountGroup(page, '')

    await new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]')).check()
    await new DsCheckbox(page.locator('ds-checkbox[value="black-widow"]')).check()

    expect(await getFormEntries(page)).toEqual([
      ['heroes', 'steve-rogers'],
      ['heroes', 'black-widow'],
    ])
  })

  test('checkbox-group should restore initially checked options after form.reset() without control', async ({
    page,
  }) => {
    await page.mount(`
      <form>
        <ds-checkbox-group name="heroes" label="Label">
          <ds-checkbox value="steve-rogers" checked>Steve Rogers</ds-checkbox>
          <ds-checkbox value="tony-stark">Tony Stark</ds-checkbox>
        </ds-checkbox-group>
      </form>
    `)

    await new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]')).uncheck()
    await new DsCheckbox(page.locator('ds-checkbox[value="tony-stark"]')).check()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['heroes', 'steve-rogers']])
  })

  test('checkbox-group should submit after user input', async ({ page }) => {
    await mountGroup(page, 'control value="steve-rogers"')

    await new DsCheckbox(page.locator('ds-checkbox[value="black-widow"]')).check()

    expect(await getFormEntries(page)).toEqual([
      ['heroes', 'steve-rogers'],
      ['heroes', 'black-widow'],
    ])
  })

  test('checkbox-group should submit after a programmatic value change', async ({ page }) => {
    await mountGroup(page, 'control value="steve-rogers"')

    await page.locator('ds-checkbox-group').evaluate((el: HTMLDsCheckboxGroupElement) => {
      el.value = ['tony-stark', 'black-widow']
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([
      ['heroes', 'tony-stark'],
      ['heroes', 'black-widow'],
    ])
  })

  test('checkbox-group should submit its initial value after form.reset()', async ({ page }) => {
    await mountGroup(page, 'control value="steve-rogers"')

    await new DsCheckbox(page.locator('ds-checkbox[value="black-widow"]')).check()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['heroes', 'steve-rogers']])
  })
})

test.describe('colsMd / colsLg', () => {
  const mountTiles = async (page: DsPage, attrs: string) => {
    await page.mount(`
      <div style="width: 100%">
        <ds-checkbox-group control label="Label" tile ${attrs}>
          <ds-checkbox value="1">One</ds-checkbox>
          <ds-checkbox value="2">Two</ds-checkbox>
          <ds-checkbox value="3">Three</ds-checkbox>
        </ds-checkbox-group>
      </div>
    `)
  }
  const ratio = (page: DsPage) =>
    page.locator('ds-checkbox >> nth=0').evaluate((el: HTMLElement) => {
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

  test('cols-tablet still works (deprecated)', async ({ page }) => {
    await mountTiles(page, 'cols-tablet="2"')
    await page.setViewportSize({ width: 800, height: 800 })
    expect(await ratio(page)).toBeLessThan(52)
  })

  test('cols-md wins over cols-tablet', async ({ page }) => {
    await mountTiles(page, 'cols-tablet="3" cols-md="2"')
    await page.setViewportSize({ width: 800, height: 800 })
    expect(await ratio(page)).toBeGreaterThan(45)
    expect(await ratio(page)).toBeLessThan(52)
  })

  test('cols-tablet warns once per instance', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await mountTiles(page, 'cols-tablet="2"')
    await page.waitForChanges()
    expect(warnings.filter(w => w.includes('colsTablet'))).toHaveLength(1)
    expect(warnings.find(w => w.includes('colsTablet'))).toContain('colsMd')
  })

  test('cols-tablet set at runtime warns once', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await mountTiles(page, '')
    await page.locator('ds-checkbox-group').evaluate((el: any) => (el.colsTablet = 2))
    await page.waitForChanges()
    await page.locator('ds-checkbox-group').evaluate((el: any) => (el.colsTablet = 3))
    await page.waitForChanges()
    expect(warnings.filter(w => w.includes('colsTablet'))).toHaveLength(1)
  })

  test('standalone tile maps cols-md / cols-lg to host classes', async ({ page }) => {
    await page.mount(`<ds-checkbox tile cols-md="2" cols-lg="3" value="1">One</ds-checkbox>`)
    const el = page.locator('ds-checkbox')
    await expect(el).toHaveClass(/has-cols-2-md/)
    await expect(el).toHaveClass(/has-cols-3-lg/)
  })
})

test.describe('tile color', () => {
  const bg = (page: any, nth: number) =>
    page
      .locator('ds-checkbox >> nth=' + nth)
      .locator('label')
      .evaluate((el: HTMLElement) => getComputedStyle(el).backgroundColor)

  for (const state of ['invalid', 'disabled', 'invalid checked', 'disabled checked']) {
    test(`should not show the tile color when ${state}`, async ({ page }) => {
      await page.mount(`
        <ds-checkbox tile ${state}>Plain</ds-checkbox>
        <ds-checkbox tile tile-color="purple" ${state}>Purple</ds-checkbox>
        <ds-checkbox tile tile-color="green" ${state}>Green</ds-checkbox>
        <ds-checkbox tile tile-color="yellow" ${state}>Yellow</ds-checkbox>
      `)

      const plain = await bg(page, 0)
      expect(await bg(page, 1)).toBe(plain)
      expect(await bg(page, 2)).toBe(plain)
      expect(await bg(page, 3)).toBe(plain)
    })
  }

  for (const action of ['hover', 'active'] as const) {
    test(`should not show the tile color on ${action} when invalid`, async ({ page }) => {
      await page.mount(`
        <ds-checkbox tile invalid>Plain</ds-checkbox>
        <ds-checkbox tile tile-color="purple" invalid checked>Purple</ds-checkbox>
        <ds-checkbox tile tile-color="green" invalid>Green</ds-checkbox>
        <ds-checkbox tile tile-color="yellow" invalid checked>Yellow</ds-checkbox>
      `)

      const plainLabel = page.locator('ds-checkbox >> nth=0').locator('label')
      await plainLabel.hover()
      if (action === 'active') await page.mouse.down()
      const plain = await bg(page, 0)
      await page.mouse.up()

      for (const nth of [1, 2, 3]) {
        await page
          .locator('ds-checkbox >> nth=' + nth)
          .locator('label')
          .hover()
        if (action === 'active') await page.mouse.down()
        expect(await bg(page, nth)).toBe(plain)
        await page.mouse.up()
      }
    })
  }
})

test.describe('links in the label', () => {
  test('should follow a link when nested content inside the link is clicked', async ({ page }) => {
    await page.mount(`<ds-checkbox value="on">I accept the <a href="#terms"><strong>terms</strong></a></ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const changeSpy = await checkbox.el.spyOnEvent('dsChange')

    await page.locator('ds-checkbox strong').click()

    expect(await page.evaluate(() => location.hash)).toBe('#terms')
    expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not toggle when a slotted button is clicked', async ({ page }) => {
    await page.mount(`<ds-checkbox>A <button type="button">btn</button></ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const changeSpy = await checkbox.el.spyOnEvent('dsChange')

    await page.locator('ds-checkbox button').click()

    expect(changeSpy).toHaveReceivedEventTimes(0)
    await checkbox.assertToBeUnchecked()
  })

  test('should follow a link inside a slotted hint without toggling', async ({ page }) => {
    await page.mount(`<ds-checkbox>A<span slot="hint"><a href="#more">more</a></span></ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))
    const changeSpy = await checkbox.el.spyOnEvent('dsChange')

    await page.locator('a[href="#more"]').click()

    expect(await page.evaluate(() => location.hash)).toBe('#more')
    expect(changeSpy).toHaveReceivedEventTimes(0)
    await checkbox.assertToBeUnchecked()
  })

  test('should toggle when plain label text is clicked', async ({ page }) => {
    await page.mount(`<ds-checkbox>Label text</ds-checkbox>`)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox'))

    await page.getByText('Label text').click()

    await checkbox.assertToBeChecked()
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-checkbox name="field" value="on" ${attrs}>Checkbox</ds-checkbox>`, { disabledFieldset })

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
      `<ds-checkbox-group name="field" label="Label" control ${attrs}><ds-checkbox value="steve-rogers">Steve Rogers</ds-checkbox><ds-checkbox value="tony-stark">Tony Stark</ds-checkbox></ds-checkbox-group>`,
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
})

const reportAndReadFocusedValue = (page: DsPage) =>
  page.evaluate(() => {
    ;(document.querySelector('form') as HTMLFormElement).reportValidity()
    return (document.activeElement as HTMLDsCheckboxElement | null)?.value
  })

test.describe('native validation (group without control)', () => {
  const mount = (page: DsPage, attrs = '', firstChild = '') =>
    page.mount(`<form>
      <ds-checkbox-group name="heroes" label="Label" required ${attrs}>
        <ds-checkbox value="steve-rogers" ${firstChild}>Steve Rogers</ds-checkbox>
        <ds-checkbox value="tony-stark">Tony Stark</ds-checkbox>
      </ds-checkbox-group>
    </form>`)

  test('should make the form invalid when no checkbox is checked', async ({ page }) => {
    await mount(page)

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when a checkbox is checked', async ({ page }) => {
    await mount(page, '', 'checked')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should follow the checkboxes when they are checked and unchecked', async ({ page }) => {
    await mount(page)
    const checkbox = new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]'))

    await checkbox.check()
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(true)

    await checkbox.uncheck()
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(false)
  })

  test('should follow a checkbox that is checked programmatically', async ({ page }) => {
    await mount(page)

    await page.locator('ds-checkbox[value="steve-rogers"]').evaluate((el: HTMLDsCheckboxElement) => (el.checked = true))
    await page.waitForChanges()

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become invalid again after form.reset()', async ({ page }) => {
    await mount(page)
    await new DsCheckbox(page.locator('ds-checkbox[value="steve-rogers"]')).check()

    await resetForm(page)
    await page.waitForChanges()

    expect(await isFormValid(page)).toBe(false)
  })

  test('should not count a disabled checked checkbox', async ({ page }) => {
    await mount(page, '', 'checked disabled')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should focus the first checkbox when the form is reported invalid', async ({ page }) => {
    await mount(page)

    const activeValue = await reportAndReadFocusedValue(page)

    expect(activeValue).toBe('steve-rogers')
  })

  test('should focus the first enabled checkbox when the form is reported invalid', async ({ page }) => {
    await mount(page, '', 'disabled')

    const activeValue = await reportAndReadFocusedValue(page)

    expect(activeValue).toBe('tony-stark')
  })

  test('should keep the form valid when every checkbox is disabled', async ({ page }) => {
    await page.mount(`<form><ds-checkbox-group name="heroes" label="Label" required>
      <ds-checkbox value="a" disabled>A</ds-checkbox>
      <ds-checkbox value="b" disabled>B</ds-checkbox>
    </ds-checkbox-group></form>`)

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become invalid when the only checked checkbox is removed', async ({ page }) => {
    await mount(page, '', 'checked')
    expect(await isFormValid(page)).toBe(true)

    await page.locator('ds-checkbox[value="steve-rogers"]').evaluate(el => el.remove())
    await page.waitForChanges()

    expect(await isFormValid(page)).toBe(false)
  })

  test('should become invalid when the only checked checkbox is disabled afterwards', async ({ page }) => {
    await mount(page, '', 'checked')

    await page
      .locator('ds-checkbox[value="steve-rogers"]')
      .evaluate((el: HTMLDsCheckboxElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await isFormValid(page)).toBe(false)
  })
})
