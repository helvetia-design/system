import {
  DsDatepicker,
  DsPage,
  expect,
  getFormEntries,
  isFormValid,
  mountInForm,
  resetForm,
  test,
} from '@helvetia-design/playwright'

const mountExcluding20July = async (page: DsPage) => {
  await page.mount(`<ds-datepicker label="Label"></ds-datepicker>`)
  const date = new DsDatepicker(page.locator('ds-datepicker'))
  await date.el.evaluate((el: HTMLDsDatepickerElement) => {
    el.allowedDates = iso => iso !== '2026-07-20'
  })
  await page.waitForChanges()
  return { date, changeSpy: await date.el.spyOnEvent('dsChange') }
}

test.describe('value assigned after load', () => {
  test('should render a value that is assigned after the component has loaded', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.assertValue('')

    await date.el.evaluate((el: HTMLDsDatepickerElement) => {
      el.value = '2026-07-13'
    })
    await page.waitForChanges()

    await date.assertValue('13.07.2026')
  })

  test('should render a value that is re-assigned to the same date after the component has loaded', async ({
    page,
  }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.el.evaluate((el: HTMLDsDatepickerElement) => {
      el.value = '2026-07-13'
      el.value = '2026-07-13'
    })
    await page.waitForChanges()

    await date.assertValue('13.07.2026')
  })

  test('should not emit dsChange when the value is set programmatically', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.el.evaluate((el: HTMLDsDatepickerElement) => {
      el.value = '2026-07-13'
    })
    await page.waitForChanges()

    await date.assertValue('13.07.2026')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not emit dsChange for an initial value on mount', async ({ page }) => {
    await page.mount(`<div id="host"></div>`)

    await page.evaluate(() => {
      const w = window as unknown as { dsChangeCount: number }
      w.dsChangeCount = 0
      const el = document.createElement('ds-datepicker')
      el.setAttribute('label', 'Date of birth')
      el.setAttribute('value', '2026-07-13')
      el.addEventListener('dsChange', () => w.dsChangeCount++)
      document.getElementById('host')?.appendChild(el)
    })
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    await date.assertValue('13.07.2026')

    expect(await page.evaluate(() => (window as unknown as { dsChangeCount: number }).dsChangeCount)).toBe(0)
  })

  test('should not emit dsChange on focus and blur after the value is set programmatically', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.el.evaluate((el: HTMLDsDatepickerElement) => {
      el.value = '2026-07-13'
    })
    await page.waitForChanges()
    await date.nativeInput.focus()
    await date.blur()
    await page.waitForChanges()

    await date.assertValue('13.07.2026')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should display an out-of-range value that is set programmatically', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Label" max="2026-07-20"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.el.evaluate((el: HTMLDsDatepickerElement) => {
      el.value = '2026-07-25'
    })
    await page.waitForChanges()

    await date.assertValue('25.07.2026')
    await expect(date.el).toHaveJSProperty('value', '2026-07-25')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('type', () => {
  test('should set value when typing a date', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.type('13.07.2026')
    await date.blur()
    await page.waitForChanges()

    await date.assertValue('13.07.2026')
  })

  test('should emit dsChange once when typing a full date', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.type('13.07.2026')
    await date.blur()
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('2026-07-13')
  })

  test('should emit dsChange when a short date is expanded on blur', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.type('13.07.26')
    await date.blur()
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('2026-07-13')
    await date.assertValue('13.07.2026')
  })

  test('should pad single-digit day and month typed with dividers', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.type('3.1.26')
    await date.blur()
    await page.waitForChanges()

    await date.assertValue('03.01.2026')
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('2026-01-03')
  })

  test('should clear value when only the year is deleted and the field is blurred', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth" value="2026-01-15"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.nativeInput.click()
    await date.nativeInput.press('End')
    await date.nativeInput.press('Backspace')
    await date.nativeInput.press('Backspace')
    await date.nativeInput.press('Backspace')
    await date.nativeInput.press('Backspace')
    await date.blur()
    await page.waitForChanges()

    await date.assertValue('__.__.____')
    await expect(changeSpy).toHaveReceivedEventDetail(null)
  })
})

test.describe('min / max', () => {
  test('should accept a date within range when typed', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Label" min="2026-07-10" max="2026-07-20"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.type('15.07.2026')
    await date.blur()
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('2026-07-15')
    await date.assertValue('15.07.2026')
  })

  test('should reject a date below min when typed', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Label" min="2026-07-10"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.type('05.07.2026')
    await date.blur()
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await date.assertValue('')
  })

  test('should reject a date above max when typed', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Label" max="2026-07-20"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.type('25.07.2026')
    await date.blur()
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await date.assertValue('')
  })

  test('should accept a date within range when picked', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Label" min="2026-07-01" max="2026-07-31"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.pick('2026-07-15')
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('2026-07-15')
    await date.assertValue('15.07.2026')
  })
})

test.describe('runtime prop changes', () => {
  test('should accept a typed date before min when min-year allows it', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Label" min="2024-06-15" min-year="2020"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.type('01.01.2023')
    await date.blur()
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventDetail('2023-01-01')
    await date.assertValue('01.01.2023')
  })

  test('should disable calendar dates when allowedDates changes after load', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Label" value="2026-07-13"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.el.evaluate((el: HTMLDsDatepickerElement) => {
      el.allowedDates = iso => iso !== '2026-07-20'
    })
    await page.waitForChanges()
    await date.triggerButton.click()

    await expect(
      date.el.locator('.air-datepicker-cell.-day-[data-year="2026"][data-month="6"][data-date="20"]'),
    ).toHaveClass(/-disabled-/)
  })

  test('should reject a typed date that allowedDates excludes', async ({ page }) => {
    const { date, changeSpy } = await mountExcluding20July(page)

    await date.type('20.07.2026')
    await date.blur()
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await date.assertValue('')
  })

  test('should accept a typed date that allowedDates permits', async ({ page }) => {
    const { date, changeSpy } = await mountExcluding20July(page)

    await date.type('21.07.2026')
    await date.blur()
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventDetail('2026-07-21')
    await date.assertValue('21.07.2026')
  })

  test('should open on the new defaultDate when it changes after load', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Label"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.el.evaluate((el: HTMLDsDatepickerElement) => {
      el.defaultDate = '2031-05-10'
    })
    await page.waitForChanges()
    await date.triggerButton.click()

    await expect(
      date.el.locator('.air-datepicker-cell.-day-[data-year="2031"][data-month="4"][data-date="10"]'),
    ).toBeVisible()
  })
})

test.describe('pick', () => {
  test('should select date via picker and emit dsChange', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.pick('2026-07-13')
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('2026-07-13')
    await date.assertValue('13.07.2026')
  })
})

test.describe('inline', () => {
  test('should emit dsChange when picking a date', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date" inline></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'), { inline: true })
    const changeSpy = await date.el.spyOnEvent('dsChange')

    await date.pick('2026-07-13')
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('2026-07-13')
    await date.assertValue('2026-07-13')
  })

  test('should emit dsBlur after dsChange when picking a date', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date" inline></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'), { inline: true })
    const changeSpy = await date.el.spyOnEvent('dsChange')
    const blurSpy = await date.el.spyOnEvent('dsBlur')

    await date.pick('2026-07-13')
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })

  test('should not emit dsInput when picking a date', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date" inline></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'), { inline: true })
    const inputSpy = await date.el.spyOnEvent('dsInput')

    await date.pick('2026-07-13')
    await page.waitForChanges()

    await expect(inputSpy).toHaveReceivedEventTimes(0)
  })

  test.describe('min / max', () => {
    test('should emit dsChange when picking a date within range', async ({ page }) => {
      await page.mount(`<ds-datepicker label="Date" inline min="2026-07-01" max="2026-07-31"></ds-datepicker>`)
      const date = new DsDatepicker(page.locator('ds-datepicker'), { inline: true })
      const changeSpy = await date.el.spyOnEvent('dsChange')

      await date.pick('2026-07-15')
      await page.waitForChanges()

      await expect(changeSpy).toHaveReceivedEventTimes(1)
      await expect(changeSpy).toHaveReceivedEventDetail('2026-07-15')
      await date.assertValue('2026-07-15')
    })

    test('should not emit dsChange when clicking an out-of-range date', async ({ page }) => {
      await page.mount(
        `<ds-datepicker label="Date" inline min="2026-07-15" max="2026-07-31" default-date="2026-07-15"></ds-datepicker>`,
      )
      const date = new DsDatepicker(page.locator('ds-datepicker'), { inline: true })
      const changeSpy = await date.el.spyOnEvent('dsChange')

      const disabledCell = date.el.locator(
        '.air-datepicker-cell.-day-[data-year="2026"][data-month="6"][data-date="10"]',
      )
      await disabledCell.waitFor({ state: 'visible' })
      await disabledCell.click({ force: true })
      await page.waitForChanges()

      await expect(changeSpy).toHaveReceivedEventTimes(0)
    })
  })

  test.describe('disabled', () => {
    test('should render as a regular disabled input instead of the calendar', async ({ page }) => {
      await page.mount(`<ds-datepicker label="Date" inline disabled value="2026-07-13"></ds-datepicker>`)
      const date = page.locator('ds-datepicker')

      // No always-visible calendar — the picker's DOM lives in the same (closed, unreachable)
      // #popup markup as a regular non-inline date, since there's no trigger to open it while
      // disabled.
      await expect(date.locator('#inline')).toHaveCount(0)
      await expect(date.locator('#popup')).toHaveAttribute('aria-hidden', 'true')
      await expect(date.locator('#input')).toBeDisabled()
      await expect(date.locator('#input')).toHaveValue('13.07.2026')
      await expect(date.locator('#trigger')).toHaveCount(0)
    })

    test('should show the calendar again once re-enabled', async ({ page }) => {
      await page.mount(`<ds-datepicker label="Date" inline disabled value="2026-07-13"></ds-datepicker>`)
      const date = page.locator('ds-datepicker')

      await date.evaluate((el: any) => (el.disabled = false))
      await page.waitForChanges()

      await expect(date.locator('#inline')).toHaveCount(1)
      await expect(date.locator('#input')).toHaveCount(0)
    })
  })
})

test.describe('disabled', () => {
  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-datepicker name="field" label="Date" value="2026-07-13"></ds-datepicker></form>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))
    expect(await getFormEntries(page)).toEqual([['field', '2026-07-13']])

    await date.el.evaluate((el: HTMLDsDatepickerElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-datepicker name="field" label="Date" value="2026-07-13"></ds-datepicker></fieldset></form>`,
    )
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.assertToBeDisabled()
    expect(await getFormEntries(page)).toEqual([])

    await page.locator('fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', '2026-07-13']])
  })
})

test.describe('disabled cells', () => {
  test('should mark out-of-range day cells with aria-disabled', async ({ page }) => {
    await page.mount(
      `<ds-datepicker label="Date" inline value="2026-07-15" min="2026-07-10" max="2026-07-20"></ds-datepicker>`,
    )
    const date = new DsDatepicker(page.locator('ds-datepicker'), { inline: true })
    const disabledCells = date.el.locator('.air-datepicker-cell.-day-.-disabled-')
    const enabledCells = date.el.locator('.air-datepicker-cell.-day-:not(.-disabled-):not(.-other-month-)')

    expect(await disabledCells.count()).toBeGreaterThan(0)
    for (const cell of await disabledCells.all()) await expect(cell).toHaveAttribute('aria-disabled', 'true')
    for (const cell of await enabledCells.all()) await expect(cell).not.toHaveAttribute('aria-disabled')
  })
})

test.describe('moved in the DOM', () => {
  test('should still open the calendar and accept a typed date after being moved', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Date of birth"></ds-datepicker>`)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.el.evaluate(el => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(el)
    })
    await page.waitForChanges()

    await date.type('13.07.2026')
    await date.blur()
    await page.waitForChanges()
    await date.assertValue('13.07.2026')

    const changeSpy = await date.el.spyOnEvent('dsChange')
    await date.pick('2026-07-20')
    await page.waitForChanges()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('2026-07-20')
    await date.assertValue('20.07.2026')
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-datepicker label="Label" required="false"></ds-datepicker>`)
    const datepicker = new DsDatepicker(page.locator('ds-datepicker'))

    await expect(datepicker.el).toHaveJSProperty('required', false)
    await expect(datepicker.nativeInput).toHaveJSProperty('required', false)
  })
})

test.describe('native form', () => {
  const mount = (page: DsPage) =>
    page.mount(`<form><ds-datepicker name="field" label="Date" value="2026-07-13"></ds-datepicker></form>`)

  test('should submit a typed date', async ({ page }) => {
    await mount(page)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.nativeInput.click()
    await date.nativeInput.press('ControlOrMeta+a')
    await date.nativeInput.pressSequentially('14.07.2026')
    await date.blur()

    expect(await getFormEntries(page)).toEqual([['field', '2026-07-14']])
  })

  test('should submit a picked date', async ({ page }) => {
    await mount(page)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.pick('2026-07-20')
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', '2026-07-20']])
  })

  test('should submit a programmatic date', async ({ page }) => {
    await mount(page)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.el.evaluate((el: HTMLDsDatepickerElement) => {
      el.value = '2026-08-01'
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', '2026-08-01']])
  })

  test('should submit the initial date after form.reset()', async ({ page }) => {
    await mount(page)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.pick('2026-07-20')
    await page.waitForChanges()
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['field', '2026-07-13']])
    await date.assertValue('13.07.2026')
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-datepicker name="field" label="Label" ${attrs}></ds-datepicker>`, { disabledFieldset })

  test('should make the form invalid when required and empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required and filled', async ({ page }) => {
    await mount(page, 'required value="2026-07-13"')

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

  test('should become valid while typing a full date, before blur', async ({ page }) => {
    await mount(page, 'required')
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.type('13.07.2026')

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become invalid again when the typed date is cleared before blur', async ({ page }) => {
    await mount(page, 'required value="2026-07-13"')
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.nativeInput.click()
    await date.nativeInput.press('ControlOrMeta+A')
    await date.nativeInput.press('Backspace')

    expect(await isFormValid(page)).toBe(false)
  })
})

test.describe('form reset', () => {
  const mount = (page: DsPage) =>
    page.mount(`
      <form id="own"><ds-datepicker name="field" label="Date"></ds-datepicker></form>
      <form id="other"><input name="other" /></form>
    `)

  test('should keep a partially typed date when an unrelated form is reset', async ({ page }) => {
    await mount(page)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.type('13.07.20')
    await resetForm(page, '#other')
    await page.waitForChanges()

    await date.assertValue('13.07.20__')
  })

  test('should clear a typed date when its own form is reset', async ({ page }) => {
    await mount(page)
    const date = new DsDatepicker(page.locator('ds-datepicker'))

    await date.type('13.07.2026')
    await date.blur()
    await resetForm(page, '#own')
    await page.waitForChanges()

    await expect(date.el).not.toHaveAttribute('value')
    await date.assertValue('')
  })
})
