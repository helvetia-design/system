import {
  DsPage,
  DsSelect,
  expect,
  getFormEntries,
  isFormValid,
  mountInForm,
  resetForm,
  test,
} from '@helvetia-design/playwright'
import { Locator } from '@playwright/test'

const COUNTRY_OPTIONS = [
  { label: 'Switzerland', value: 'ch' },
  { label: 'Germany', value: 'de' },
  { label: 'Austria', value: 'at' },
  { label: 'France', value: 'fr' },
  { label: 'Italy', value: 'it' },
]

const LANGUAGE_OPTIONS = [
  { label: 'German', value: 'de' },
  { label: 'French', value: 'fr' },
  { label: 'Italian', value: 'it' },
]

const CITY_GROUPS = [
  {
    label: 'Switzerland',
    options: [
      { label: 'Zurich', value: 'ch-zh' },
      { label: 'Basel', value: 'ch-bs' },
      { label: 'Bern', value: 'ch-be' },
    ],
  },
  {
    label: 'Germany',
    options: [
      { label: 'Berlin', value: 'de-be' },
      { label: 'Munich', value: 'de-mu' },
    ],
  },
]

const countListeners = async (page: DsPage, expression: string): Promise<number> => {
  const cdp = await page.context().newCDPSession(page)
  const { result } = await cdp.send('Runtime.evaluate', { expression })
  const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId! })
  await cdp.detach()
  return listeners.length
}

const setOptions = async (page: DsPage, el: Locator, options: typeof COUNTRY_OPTIONS) => {
  await el.evaluate((node, opts) => ((node as any).options = opts), options)
  await page.waitForChanges()
}

const setOptionGroups = async (page: DsPage, el: Locator, groups: typeof CITY_GROUPS) => {
  await el.evaluate((node, g) => ((node as any).optionGroups = g), groups)
  await page.waitForChanges()
}

test.describe('dsChange', () => {
  test('should fire dsChange with the option value when selected by label', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const changeSpy = await select.el.spyOnEvent('dsChange')

    await select.select('Italy')

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('it')
    await select.assertValue('Italy')
  })

  test('should fire dsChange with an array of values in multiple mode', async ({ page }) => {
    await page.mount(`<ds-select label="Languages" multiple></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, LANGUAGE_OPTIONS)
    const changeSpy = await select.el.spyOnEvent('dsChange')

    await select.selectMultiple(['German', 'Italian'])

    await expect(changeSpy).toHaveReceivedEventTimes(2)
    await expect(changeSpy).toHaveReceivedEventDetail(['de', 'it'])
    await select.assertValue(['German', 'Italian'])
  })

  test('should not fire dsChange when the value is set programmatically', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const changeSpy = await select.el.spyOnEvent('dsChange')

    await select.el.evaluate((el: HTMLDsSelectElement) => (el.value = 'it'))
    await page.waitForChanges()
    await select.assertValue('Italy')
    await expect(changeSpy).toHaveReceivedEventTimes(0)

    await select.select('Germany')
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('de')
  })

  test('should keep a value that is set before its options exist', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    const changeSpy = await select.el.spyOnEvent('dsChange')

    await select.el.evaluate((el: HTMLDsSelectElement) => (el.value = 'de'))
    await page.waitForChanges()
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await expect(select.el).toHaveJSProperty('value', 'de')
    await select.assertValue('Germany')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('dsFocus and dsBlur', () => {
  test('should fire dsFocus and dsBlur once when tabbing in and out', async ({ page }) => {
    await page.mount(`
      <button data-testid="before">Before</button>
      <ds-select label="Country"></ds-select>
      <button data-testid="after">After</button>
    `)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const focusSpy = await select.el.spyOnEvent('dsFocus')
    const blurSpy = await select.el.spyOnEvent('dsBlur')

    await page.getByTestId('before').focus()
    await page.keyboard.press('Tab')
    await expect(select.trigger).toBeFocused()
    await expect(focusSpy).toHaveReceivedEventTimes(1)
    await expect(blurSpy).toHaveReceivedEventTimes(0)

    await page.keyboard.press('Tab')
    await expect(page.getByTestId('after')).toBeFocused()
    await expect(focusSpy).toHaveReceivedEventTimes(1)
    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })

  test('should not fire dsBlur when the popup opens and closes while the trigger keeps focus', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const focusSpy = await select.el.spyOnEvent('dsFocus')
    const blurSpy = await select.el.spyOnEvent('dsBlur')

    await select.trigger.focus()
    await page.keyboard.press('Enter')
    await select.assertOpen()
    await page.keyboard.press('Escape')
    await select.assertClosed()

    await expect(select.trigger).toBeFocused()
    await expect(focusSpy).toHaveReceivedEventTimes(1)
    await expect(blurSpy).toHaveReceivedEventTimes(0)
  })

  test('should not fire dsBlur when focus moves into the search input', async ({ page }) => {
    await page.mount(`<ds-select label="Country" searchable></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const focusSpy = await select.el.spyOnEvent('dsFocus')
    const blurSpy = await select.el.spyOnEvent('dsBlur')

    await select.open()
    await select.assertOpen()
    await expect(select.searchInput).toBeFocused()

    await expect(focusSpy).toHaveReceivedEventTimes(1)
    await expect(blurSpy).toHaveReceivedEventTimes(0)
  })

  test('should fire dsBlur once when clicking outside the open popup', async ({ page }) => {
    await page.mount(`<button data-testid="outside">Outside</button><ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const blurSpy = await select.el.spyOnEvent('dsBlur')

    await select.open()
    await expect(select.trigger).toHaveAttribute('aria-activedescendant', /.+/)
    await page.getByTestId('outside').click()
    await select.assertClosed()

    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })
})

test.describe('closeOnSelect', () => {
  test('should close the dropdown after selecting an option in single mode', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.open()
    await select.assertOpen()
    await select.option('Italy').click()

    await select.assertClosed()
  })

  test('should keep the dropdown open after selecting an option in multiple mode', async ({ page }) => {
    await page.mount(`<ds-select label="Languages" multiple></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, LANGUAGE_OPTIONS)

    await select.open()
    await select.assertOpen()
    await select.option('German').click()

    await select.assertOpen()
  })

  test('should close the dropdown after selecting an option via keyboard in single mode', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.trigger.focus()
    await select.trigger.press('Enter')
    await select.assertOpen()
    await select.trigger.press('ArrowDown')
    await select.trigger.press('Enter')

    await select.assertClosed()
  })
})

test.describe('keyboard navigation after mouse click', () => {
  test('should keep keyboard navigation working after clicking an option in multiple mode', async ({ page }) => {
    await page.mount(`<ds-select label="Languages" multiple></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, LANGUAGE_OPTIONS)

    await select.open()
    await select.option('German').click()
    await select.assertOpen()

    await select.trigger.press('ArrowDown')
    await select.assertHighlighted('French')
  })

  test('should keep the trigger focused after clicking an option in single mode', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.open()
    await select.option('Italy').click()

    await expect(select.trigger).toBeFocused()
  })
})

test.describe('multiple chips', () => {
  test('should exclude the chip delete buttons from the tab order', async ({ page }) => {
    await page.mount(`<ds-select label="Languages" multiple></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, LANGUAGE_OPTIONS)

    await select.selectMultiple(['German', 'Italian'])

    const deleteButtons = select.el.locator('.ss-value-delete')
    await expect(deleteButtons).toHaveCount(2)
    for (const button of await deleteButtons.all()) {
      await expect(button).toHaveAttribute('tabindex', '-1')
    }
  })
})

test.describe('grouped options', () => {
  test('should select an option nested in a group by its label', async ({ page }) => {
    await page.mount(`<ds-select label="Location"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptionGroups(page, select.el, CITY_GROUPS)
    const changeSpy = await select.el.spyOnEvent('dsChange')

    await select.select('Basel')

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('ch-bs')
    await select.assertValue('Basel')
  })
})

test.describe('searchable', () => {
  test('should translate the search texts after a language change', async ({ page }) => {
    await page.mount(`<ds-select label="Country" searchable></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await page.evaluate(() => ((window as any).DesignSystem.config.language = 'fr'))
    await page.waitForChanges()
    await select.search('zzz')

    await expect(select.searchInput).toHaveAttribute('placeholder', 'Rechercher…')
    await expect(select.searchInput).toHaveAttribute('aria-label', 'Rechercher…')
    await expect(select.el.locator('.ss-list .ss-search')).toHaveText('Aucun résultat')
  })

  test('should translate the clear, remove and listbox names after a language change', async ({ page }) => {
    await page.mount(`<ds-select label="Country" multiple clearable></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    await select.selectMultiple(['Switzerland'])

    await page.evaluate(() => ((window as any).DesignSystem.config.language = 'de'))
    await page.waitForChanges()

    await expect(select.clearButton).toHaveAttribute('aria-label', 'Auswahl löschen')
    await expect(select.el.locator('.ss-value-delete')).toHaveAttribute('aria-label', 'Entfernen Switzerland')
    await expect(select.el.locator('.ss-list')).toHaveAttribute('aria-labelledby', 'label')
    await expect(select.el.locator('.ss-list')).not.toHaveAttribute('aria-label')
  })

  test('should filter options by the typed text', async ({ page }) => {
    await page.mount(`<ds-select label="Country" searchable></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.search('Ger')

    await expect(select.option('Germany')).toBeVisible()
    await expect(select.option('France')).toBeHidden()
  })

  test('should still select the filtered option by label', async ({ page }) => {
    await page.mount(`<ds-select label="Country" searchable></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const changeSpy = await select.el.spyOnEvent('dsChange')

    await select.search('Ger')
    await select.option('Germany').click()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('de')
  })
})

test.describe('clearable', () => {
  test('should clear the selected value and fire dsChange with null', async ({ page }) => {
    await page.mount(`<ds-select label="Country" clearable value="it"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const changeSpy = await select.el.spyOnEvent('dsChange')

    await select.clear()

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(null)
  })
})

test.describe('trigger aria state', () => {
  test('should describe, and expose invalid and required on the trigger, kept in sync', async ({ page }) => {
    await page.mount(`<ds-select label="Country" description="Pick one" required></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await expect(select.trigger).toHaveAttribute('aria-describedby', 'description')
    await expect(select.trigger).toHaveAttribute('aria-invalid', 'false')
    await expect(select.trigger).toHaveAttribute('aria-required', 'true')

    await select.el.evaluate((el: HTMLDsSelectElement) => {
      el.invalid = true
      el.required = false
    })
    await page.waitForChanges()

    await expect(select.trigger).toHaveAttribute('aria-invalid', 'true')
    await expect(select.trigger).toHaveAttribute('aria-required', 'false')
  })
})

test.describe('closed dropdown in the accessibility tree', () => {
  for (const state of ['', 'disabled']) {
    test(`should not expose options while closed (${state || 'enabled'})`, async ({ page }) => {
      await page.mount(`<ds-select ${state} label="Country"></ds-select>`)
      const select = new DsSelect(page.locator('ds-select'))
      await setOptions(page, select.el, COUNTRY_OPTIONS)

      await expect(select.el.getByRole('combobox', { name: 'Country' })).toBeVisible()
      await expect(select.el.getByRole('option')).toHaveCount(0)
      await expect(select.el.getByRole('listbox')).toHaveCount(0)
    })
  }

  test('should expose options again once opened and hide them after closing', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.trigger.click()
    await expect(select.el.getByRole('option')).toHaveCount(COUNTRY_OPTIONS.length)

    await page.keyboard.press('Escape')
    await expect(select.el.getByRole('option')).toHaveCount(0)
  })
})

test.describe('disabled', () => {
  test('should not open the dropdown or fire dsChange when disabled', async ({ page }) => {
    await page.mount(`<ds-select label="Country" disabled></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const changeSpy = await select.el.spyOnEvent('dsChange')

    await select.trigger.click({ force: true })
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')

    await select.assertToBeDisabled()
    await select.assertClosed()
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })

  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-select name="country" label="Country" value="it"></ds-select></form>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    expect(await getFormEntries(page)).toContainEqual(['country', expect.anything()])

    await select.el.evaluate((el: HTMLDsSelectElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).not.toContainEqual(['country', expect.anything()])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-select name="country" label="Country" value="it"></ds-select></fieldset></form>`,
    )
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.assertToBeDisabled()
    expect(await getFormEntries(page)).not.toContainEqual(['country', expect.anything()])

    await page.locator('fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toContainEqual(['country', expect.anything()])
  })
})

test.describe('form reset', () => {
  test('should reset to the initial value', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-select name="country" label="Country" value="it"></ds-select>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.select('Germany')
    await select.assertValue('Germany')

    await page.getByTestId('reset').click()
    await page.waitForChanges()

    await select.assertValue('Italy')
  })
})

test.describe('slotted options', () => {
  test('should not throw when the currently selected slotted option is removed', async ({ page }) => {
    await page.mount(`
      <ds-select label="Sport">
        <ds-select-option value="running">Running</ds-select-option>
        <ds-select-option value="climbing">Climbing</ds-select-option>
        <ds-select-option value="surfing">Surfing</ds-select-option>
      </ds-select>
    `)
    const select = new DsSelect(page.locator('ds-select'))
    const pageErrors: string[] = []
    page.on('pageerror', error => pageErrors.push(error.message))

    await select.select('Running')
    await select.assertValue('Running')

    // Mirrors baloise/design-system#1879: a consumer re-filtering slotted
    // ds-select-option children (e.g. React state-driven filtering) can remove
    // the option that is currently selected.
    await select.el.evaluate(el => {
      el.querySelector('ds-select-option[value="running"]')?.remove()
    })
    await page.waitForChanges()

    expect(pageErrors).toEqual([])
  })
})

test.describe('aria-label', () => {
  test('should use the label prop as the accessible name by default', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await expect(select.trigger).toHaveAttribute('aria-labelledby', 'label')
    await expect(select.trigger).not.toHaveAttribute('aria-label')
  })

  test('should let a consumer-provided aria-label override the accessible name', async ({ page }) => {
    await page.mount(`<ds-select label="Country" aria-label="Custom name"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await expect(select.trigger).toHaveAttribute('aria-label', 'Custom name')
    await expect(select.trigger).not.toHaveAttribute('aria-labelledby')
  })
})

test.describe('inherited attributes', () => {
  test('should not put a consumer aria-label on the hidden native select', async ({ page }) => {
    await page.mount(`<ds-select label="Country" aria-label="Custom name"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await expect(select.el.locator('select')).not.toHaveAttribute('aria-label')
    await expect(select.trigger).toHaveAttribute('aria-label', 'Custom name')
  })

  test('should apply a consumer tabindex to the trigger', async ({ page }) => {
    await page.mount(`<ds-select label="Country" tabindex="-1"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await expect(select.trigger).toHaveAttribute('tabindex', '-1')
  })
})

test.describe('readonly', () => {
  test('should not change value or fire dsChange when readonly', async ({ page }) => {
    await page.mount(`<ds-select label="Country" value="it" readonly></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const changeSpy = await select.el.spyOnEvent('dsChange')

    await select.trigger.click({ force: true })
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.waitForChanges()

    await select.assertClosed()
    await select.assertValue('Italy')
    await expect(select.el).toHaveJSProperty('value', 'it')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('moved in the DOM', () => {
  test('should still open the dropdown and select an option after being moved', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.el.evaluate(el => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(el)
    })
    await page.waitForChanges()

    const changeSpy = await select.el.spyOnEvent('dsChange')
    await select.select('Italy')

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('it')
    await select.assertValue('Italy')
  })

  test('should not keep the listeners of earlier pickers after repeated moves', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    const root = `document.querySelector('ds-select').shadowRoot`
    const targets = [root, `${root}.querySelector('#popup')`, `${root}.querySelector('label')`]
    const before = await Promise.all(targets.map(target => countListeners(page, target)))

    for (let i = 0; i < 5; i++) {
      await select.el.evaluate(el => {
        const newParent = document.createElement('div')
        document.body.appendChild(newParent)
        newParent.appendChild(el)
      })
      await page.waitForChanges()
    }

    const after = await Promise.all(targets.map(target => countListeners(page, target)))
    expect(after).toEqual(before)
  })
})

test.describe('outside click', () => {
  test('should close after clicking outside', async ({ page }) => {
    await page.mount(`
      <button data-testid="outside">Outside</button>
      <ds-select label="Country"></ds-select>
    `)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.open()
    await expect(select.trigger).toHaveAttribute('aria-activedescendant', /.+/)
    await page.getByTestId('outside').click()

    await select.assertClosed()
  })
})

test.describe('reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  test('should stay open after clicking the trigger', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.open()

    await select.assertOpen()
  })

  test('should close after clicking the trigger again', async ({ page }) => {
    await page.mount(`<ds-select label="Country"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.open()
    await select.assertOpen()
    await select.open()

    await select.assertClosed()
  })

  test('should stay open after clicking an option in multiple mode', async ({ page }) => {
    await page.mount(`<ds-select label="Languages" multiple></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, LANGUAGE_OPTIONS)

    await select.open()
    await select.option('German').click()

    await select.assertOpen()
    await select.assertValue(['German'])
  })

  test('should close after clicking outside', async ({ page }) => {
    await page.mount(`
      <button data-testid="outside">Outside</button>
      <ds-select label="Country"></ds-select>
    `)
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)

    await select.open()
    await select.assertOpen()
    await page.getByTestId('outside').click()

    await select.assertClosed()
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-select label="Label" required="false"></ds-select>`)
    const select = new DsSelect(page.locator('ds-select'))

    await expect(select.el).toHaveJSProperty('required', false)
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-select name="field" label="Label" ${attrs}></ds-select>`, { disabledFieldset })

  test('should make the form invalid when required and empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required and filled', async ({ page }) => {
    await mount(page, 'required value="it"')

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

  test('should focus its trigger when the form is reported invalid', async ({ page }) => {
    await mount(page, 'required')

    const focusedClass = await page.evaluate(() => {
      ;(document.querySelector('form') as HTMLFormElement).reportValidity()
      return document.querySelector('ds-select')?.shadowRoot?.activeElement?.className
    })

    expect(focusedClass).toContain('ss-main')
  })

  test('should follow the selection: invalid, valid, invalid again, and invalid after form.reset()', async ({
    page,
  }) => {
    await mount(page, 'required')
    const select = new DsSelect(page.locator('ds-select'))
    await setOptions(page, select.el, COUNTRY_OPTIONS)
    expect(await isFormValid(page)).toBe(false)

    await select.select('Italy')
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(true)

    await select.el.evaluate((el: HTMLDsSelectElement) => (el.value = null))
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(false)

    await select.select('Italy')
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(true)

    await resetForm(page)
    await page.waitForChanges()
    expect(await isFormValid(page)).toBe(false)
  })
})
