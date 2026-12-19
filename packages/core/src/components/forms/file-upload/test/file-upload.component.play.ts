import { DsFileUpload, DsPage, isFormValid, mountInForm, test } from '@helvetia-design/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

const file = (name: string, mimeType = 'text/plain') => ({ name, mimeType, buffer: Buffer.from(name) })

const recordDetails = (el: Locator, eventName: string) =>
  el.evaluate((node: HTMLDsFileUploadElement, name: string) => {
    const store = ((window as unknown as { recorded?: Record<string, unknown[]> }).recorded ??= {})
    const entries: unknown[] = (store[name] = [])
    node.addEventListener(name, e => {
      const detail = (e as CustomEvent<File[] | { reasons: string[]; file: File }>).detail
      entries.push(
        Array.isArray(detail) ? detail.map(f => f.name) : { reasons: detail.reasons, name: detail.file.name },
      )
    })
  }, eventName)

const readDetails = (page: Page, eventName: string) =>
  page.evaluate(name => (window as unknown as { recorded: Record<string, unknown[]> }).recorded[name], eventName)

const dropFiles = async (page: DsPage, component: DsFileUpload, ...names: string[]) => {
  const dataTransfer = await page.evaluateHandle(fileNames => {
    const dt = new DataTransfer()
    fileNames.forEach(name => dt.items.add(new File([name], name, { type: 'text/plain' })))
    return dt
  }, names)
  await component.dropZone.dispatchEvent('drop', { dataTransfer })
  await page.waitForChanges()
}

test.describe('language', () => {
  test('should render the default label and drag status in the configured language', async ({ page }) => {
    await page.mount(`<ds-file-upload></ds-file-upload>`)
    const el = page.locator('ds-file-upload')
    const component = new DsFileUpload(el)

    await el.evaluate((node: HTMLDsFileUploadElement) => node.configChanged({ language: 'de', region: 'CH' }))
    await expect(component.label).toContainText('Datei auswählen oder hierher ziehen...')

    await component.dropZone.dispatchEvent('dragenter')
    await expect(component.dragStatus).toHaveText('Dateien hier ablegen')
  })

  test('should prefer an explicit label over the localized default', async ({ page }) => {
    await page.mount(`<ds-file-upload label="Lebenslauf"></ds-file-upload>`)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await expect(component.label).toContainText('Lebenslauf')
  })
})

test.describe('value assigned after load', () => {
  test('should render a value that is assigned after the component has loaded', async ({ page }) => {
    await page.mount(`<ds-file-upload label="Upload"></ds-file-upload>`)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.assertHasNoFileList()

    await component.el.evaluate((el: HTMLDsFileUploadElement) => {
      el.value = [new File(['content'], 'file1.txt', { type: 'text/plain' })]
    })
    await page.waitForChanges()

    await component.assertHasFileList()
    await expect(component.fileList).toContainText('file1.txt')
  })

  test('should render a value that is re-assigned to the same files after the component has loaded', async ({
    page,
  }) => {
    await page.mount(`<ds-file-upload label="Upload"></ds-file-upload>`)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.el.evaluate((el: HTMLDsFileUploadElement) => {
      const files = [new File(['content'], 'file1.txt', { type: 'text/plain' })]
      el.value = files
      el.value = files
    })
    await page.waitForChanges()

    await component.assertHasFileList()
    await expect(component.fileList).toContainText('file1.txt')
  })
})

test.describe('component', () => {
  test.describe('events', () => {
    test('should emit dsFocus on input focus', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      const spy = await component.el.spyOnEvent('dsFocus')

      await component.input.focus()
      await expect(spy).toHaveReceivedEventTimes(1)
    })

    test('should emit dsBlur on input blur', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      const spy = await component.el.spyOnEvent('dsBlur')

      await component.input.focus()
      await component.input.blur()
      await expect(spy).toHaveReceivedEventTimes(1)
    })

    test('should emit dsInputClick on input click', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      const spy = await component.el.spyOnEvent('dsInputClick')

      await component.click()
      await page.waitForChanges()
      await expect(spy).toHaveReceivedEventTimes(1)
    })

    test('should not emit dsInputClick when disabled', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" disabled></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      const spy = await component.el.spyOnEvent('dsInputClick')

      // Disabled fields set pointer-events: none on the host (form.style.scss `.ds-field.is-disabled`),
      // so a real click can never land on the drop-zone — force it through to assert the event still
      // doesn't fire, same pattern as the disabled date-cell click test.
      // eslint-disable-next-line playwright/no-force-option
      await component.click({ force: true })
      await page.waitForChanges()

      await component.assertToBeDisabled()
      await expect(spy).toHaveReceivedEventTimes(0)
    })
  })

  test.describe('file events', () => {
    test('should emit dsChange and dsFilesAdded with the accepted files', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" multiple></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      await recordDetails(component.el, 'dsChange')
      await recordDetails(component.el, 'dsFilesAdded')

      await component.input.setInputFiles([file('a.txt'), file('b.txt')])
      await page.waitForChanges()

      expect(await readDetails(page, 'dsChange')).toEqual([['a.txt', 'b.txt']])
      expect(await readDetails(page, 'dsFilesAdded')).toEqual([['a.txt', 'b.txt']])
      await expect(component.fileList.locator('li')).toHaveCount(2)
    })

    test('should emit dsRejectedFile with BAD_EXTENSION and add nothing for a file outside accept', async ({
      page,
    }) => {
      await page.mount(`<ds-file-upload label="Upload" accept="image/png"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      const addedSpy = await component.el.spyOnEvent('dsFilesAdded')
      await recordDetails(component.el, 'dsRejectedFile')

      await component.input.setInputFiles(file('notes.txt'))
      await page.waitForChanges()

      expect(await readDetails(page, 'dsRejectedFile')).toEqual([{ reasons: ['BAD_EXTENSION'], name: 'notes.txt' }])
      await expect(addedSpy).toHaveReceivedEventTimes(0)
      await component.assertHasNoFileList()
    })

    test('should emit dsRejectedFile with TOO_MANY_FILES for a file above max-files', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" multiple max-files="1"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      await recordDetails(component.el, 'dsRejectedFile')
      await recordDetails(component.el, 'dsFilesAdded')

      await component.input.setInputFiles([file('first.txt'), file('second.txt')])
      await page.waitForChanges()

      expect(await readDetails(page, 'dsRejectedFile')).toEqual([{ reasons: ['TOO_MANY_FILES'], name: 'second.txt' }])
      expect(await readDetails(page, 'dsFilesAdded')).toEqual([['first.txt']])
      await expect(component.fileList.locator('li')).toHaveCount(1)
    })

    test('should emit dsFilesRemoved and dsChange when the remove button is clicked', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" multiple></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      await component.input.setInputFiles([file('a.txt'), file('b.txt')])
      await page.waitForChanges()
      await recordDetails(component.el, 'dsFilesRemoved')
      await recordDetails(component.el, 'dsChange')

      await component.fileList.locator('li').first().locator('ds-button').click()
      await page.waitForChanges()

      expect(await readDetails(page, 'dsFilesRemoved')).toEqual([['a.txt']])
      expect(await readDetails(page, 'dsChange')).toEqual([['b.txt']])
      await expect(component.fileList.locator('li')).toHaveCount(1)
      await expect(component.fileList).not.toContainText('a.txt')
    })

    test('should remove the focused file and emit dsFilesRemoved when Delete is pressed', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" multiple></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      await component.input.setInputFiles([file('a.txt'), file('b.txt')])
      await page.waitForChanges()
      await recordDetails(component.el, 'dsFilesRemoved')

      const removeButton = component.fileList.locator('li').first().locator('ds-button button')
      await removeButton.focus()
      await expect(removeButton).toBeFocused()
      await page.keyboard.press('Delete')
      await page.waitForChanges()

      expect(await readDetails(page, 'dsFilesRemoved')).toEqual([['a.txt']])
      await expect(component.fileList.locator('li')).toHaveCount(1)
      await expect(component.fileList).not.toContainText('a.txt')
    })
  })

  test.describe('state', () => {
    test('should render disabled state', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" disabled></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await component.assertToBeDisabled()
    })

    test('should render invalid state', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" invalid></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await component.assertToBeInvalid()
    })

    test('should render loading state', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" loading></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await component.assertToBeLoading()
    })

    test('should render readonly state', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" readonly></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await component.assertToBeReadonly()
    })

    test('should render required state', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" required></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await component.assertToBeRequired()
    })
  })

  test.describe('methods', () => {
    test('should set focus with setFocus() method', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await component.setFocus()

      await expect(component.input).toBeFocused()
    })
  })

  test.describe('drop-zone', () => {
    test('should have accessible drop-zone part', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await expect(component.dropZone).toBeVisible()
    })

    test('should hide file-list when has-file-list is false', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" has-file-list="false"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await expect(component.fileList).toBeHidden()
    })
  })

  test.describe('multiple prop', () => {
    test('should allow multiple files when multiple is true', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" multiple></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await expect(component.input).toHaveAttribute('multiple', '')
    })

    test('should allow single file when multiple is false', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" multiple="false"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await expect(component.input).not.toHaveAttribute('multiple')
    })

    test('should keep only one file of a multi-file drop when multiple is false', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" multiple="false"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await dropFiles(page, component, 'file1.txt', 'file2.txt')

      await expect(component.fileList).toContainText('file1.txt')
      await expect(component.fileList).not.toContainText('file2.txt')
    })
  })

  test.describe('multiple prop replace', () => {
    test('should replace the selected file and emit dsFilesRemoved when multiple is false', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" multiple="false"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      await recordDetails(component.el, 'dsFilesRemoved')

      await component.input.setInputFiles(file('first.txt'))
      await page.waitForChanges()
      await component.input.setInputFiles(file('second.txt'))
      await page.waitForChanges()

      await expect(component.fileList).toContainText('second.txt')
      await expect(component.fileList).not.toContainText('first.txt')
      await expect(component.fileList.locator('li')).toHaveCount(1)
      expect(await readDetails(page, 'dsFilesRemoved')).toEqual([['first.txt']])
      await expect(component.el).toHaveJSProperty('value.length', 1)
    })

    test('should keep the previous file and not emit dsFilesRemoved when the replacement is rejected', async ({
      page,
    }) => {
      await page.mount(`<ds-file-upload label="Upload" multiple="false" accept="text/plain"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))
      await recordDetails(component.el, 'dsFilesRemoved')

      await component.input.setInputFiles(file('first.txt'))
      await page.waitForChanges()
      await component.input.setInputFiles(file('image.png', 'image/png'))
      await page.waitForChanges()

      await expect(component.fileList).toContainText('first.txt')
      await expect(component.fileList.locator('li')).toHaveCount(1)
      expect(await readDetails(page, 'dsFilesRemoved')).toEqual([])
    })
  })

  test.describe('color variant', () => {
    test('should render the primary color without a status class', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" color="primary"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await expect(component.el).not.toHaveClass(/is-(success|warning|danger)/)
    })

    test('should render the success color as is-success', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" color="success"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await expect(component.el).toHaveClass(/is-success/)
    })

    test('should render the warning color as is-warning', async ({ page }) => {
      await page.mount(`<ds-file-upload label="Upload" color="warning"></ds-file-upload>`)
      const component = new DsFileUpload(page.locator('ds-file-upload'))

      await expect(component.el).toHaveClass(/is-warning/)
    })
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-file-upload label="Label" required="false"></ds-file-upload>`)
    const fileUpload = new DsFileUpload(page.locator('ds-file-upload'))

    await expect(fileUpload.el).toHaveJSProperty('required', false)
  })
})

test.describe('value sync', () => {
  test('should keep value in sync when files are added, removed and cleared', async ({ page }) => {
    await page.mount(`<ds-file-upload label="Upload" multiple></ds-file-upload>`)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles([file('a.txt'), file('b.txt')])
    await page.waitForChanges()
    await expect(component.el).toHaveJSProperty('value.length', 2)

    await component.fileList.locator('li').first().locator('ds-button').click()
    await page.waitForChanges()
    await expect(component.el).toHaveJSProperty('value.length', 1)

    await component.clear()
    await page.waitForChanges()
    await expect(component.el).toHaveJSProperty('value.length', 0)
  })

  test('should clear user-selected files when value is set to null', async ({ page }) => {
    await page.mount(`<ds-file-upload label="Upload"></ds-file-upload>`)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles(file('a.txt'))
    await page.waitForChanges()
    await component.assertHasFileList()
    await component.el.evaluate((el: HTMLDsFileUploadElement) => {
      el.value = null as unknown as File[]
    })
    await page.waitForChanges()

    await component.assertHasNoFileList()
  })
})

test.describe('form association', () => {
  const files = [file('a.txt'), file('b.txt')]
  const formMarkup = `<form id="f" target="sink"><ds-file-upload name="docs" label="Upload"></ds-file-upload></form><iframe name="sink"></iframe>`
  const readFileNames = (page: Page) =>
    page
      .locator('#f')
      .evaluate((form: HTMLFormElement) => new FormData(form).getAll('docs').map(entry => (entry as File).name))

  test('should add the selected files to the FormData', async ({ page }) => {
    await page.mount(formMarkup)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles(files)
    await page.waitForChanges()

    expect(await readFileNames(page)).toEqual(['a.txt', 'b.txt'])
  })

  test('should pass the selected files to the formdata event of a native submit', async ({ page }) => {
    await page.mount(formMarkup)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles(files)
    await page.waitForChanges()

    const submitted = await page.locator('#f').evaluate(
      (form: HTMLFormElement) =>
        new Promise<string[]>(resolve => {
          form.addEventListener('formdata', ev => {
            resolve(ev.formData.getAll('docs').map(entry => (entry as File).name))
          })
          form.requestSubmit()
        }),
    )

    expect(submitted).toEqual(['a.txt', 'b.txt'])
  })

  test('should update the FormData when a file is removed or cleared', async ({ page }) => {
    await page.mount(formMarkup)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles(files)
    await page.waitForChanges()

    await component.fileList.locator('li').first().locator('ds-button').click()
    await page.waitForChanges()
    expect(await readFileNames(page)).toEqual(['b.txt'])
    expect(await component.input.evaluate((el: HTMLInputElement) => Array.from(el.files ?? [], f => f.name))).toEqual([
      'b.txt',
    ])

    await component.clear()
    await page.waitForChanges()
    expect(await readFileNames(page)).toEqual([])
    await expect(component.input).toHaveJSProperty('files.length', 0)
  })

  test('should clear the FormData and the file list on form reset', async ({ page }) => {
    await page.mount(formMarkup)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles(files)
    await page.waitForChanges()

    await page.locator('#f').evaluate((form: HTMLFormElement) => form.reset())
    await page.waitForChanges()

    expect(await readFileNames(page)).toEqual([])
    await component.assertHasNoFileList()
    await expect(component.input).toHaveJSProperty('files.length', 0)
  })

  test('should restore the assigned value on form reset', async ({ page }) => {
    await page.mount(formMarkup)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.el.evaluate((el: HTMLDsFileUploadElement) => {
      el.value = [new File(['init'], 'init.txt', { type: 'text/plain' })]
    })
    await component.input.setInputFiles(files)
    await page.waitForChanges()
    expect(await readFileNames(page)).toEqual(['init.txt', 'a.txt', 'b.txt'])

    await page.locator('#f').evaluate((form: HTMLFormElement) => form.reset())
    await page.waitForChanges()

    expect(await readFileNames(page)).toEqual(['init.txt'])
    await expect(component.fileList).toContainText('init.txt')
    await expect(component.fileList).not.toContainText('a.txt')
  })

  test('should not submit files of a disabled file upload', async ({ page }) => {
    await page.mount(formMarkup)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles(files)
    await page.waitForChanges()
    await component.el.evaluate((el: HTMLDsFileUploadElement) => {
      el.disabled = true
    })
    await page.waitForChanges()

    await expect(component.el).toHaveAttribute('disabled', '')
    expect(await readFileNames(page)).toEqual([])
  })

  test('should reflect the disabled prop as an attribute', async ({ page }) => {
    await page.mount(`<ds-file-upload label="Upload"></ds-file-upload>`)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.el.evaluate((el: HTMLDsFileUploadElement) => (el.disabled = true))
    await page.waitForChanges()

    await expect(component.el).toHaveAttribute('disabled', '')
  })

  test('should not mutate the previously emitted dsChange detail when a file is removed', async ({ page }) => {
    await page.mount(formMarkup)
    const component = new DsFileUpload(page.locator('ds-file-upload'))
    await component.el.evaluate((el: HTMLDsFileUploadElement) => {
      const details: File[][] = []
      el.addEventListener('dsChange', ev => details.push((ev as CustomEvent<File[]>).detail))
      ;(window as unknown as { dsChangeDetails: File[][] }).dsChangeDetails = details
    })

    await component.input.setInputFiles(files)
    await page.waitForChanges()
    await component.fileList.locator('li').first().locator('ds-button').click()
    await page.waitForChanges()

    const lengths = await page.evaluate(() =>
      (window as unknown as { dsChangeDetails: File[][] }).dsChangeDetails.map(detail => detail.length),
    )
    expect(lengths).toEqual([2, 1])
  })

  test('should end empty when value is written null before the reset, like Angular does', async ({ page }) => {
    await page.mount(formMarkup)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.el.evaluate((el: HTMLDsFileUploadElement) => {
      el.value = [new File(['init'], 'init.txt', { type: 'text/plain' })]
    })
    await component.input.setInputFiles(files)
    await page.waitForChanges()

    await page.locator('#f').evaluate((form: HTMLFormElement) => {
      ;(form.querySelector('ds-file-upload') as HTMLDsFileUploadElement).value = null as unknown as File[]
      form.reset()
    })
    await page.waitForChanges()

    expect(await readFileNames(page)).toEqual([])
    await component.assertHasNoFileList()
  })
})

test.describe('disabled fieldset', () => {
  const mount = (page: DsPage, disabledFieldset = true) =>
    mountInForm(page, `<ds-file-upload name="docs" label="Upload"></ds-file-upload>`, { disabledFieldset })

  test('should disable the native input', async ({ page }) => {
    await mount(page)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await expect(component.input).toBeDisabled()
  })

  test('should not open a file chooser on click', async ({ page }) => {
    await mount(page)
    const component = new DsFileUpload(page.locator('ds-file-upload'))
    const spy = await component.el.spyOnEvent('dsInputClick')
    let fileChoosers = 0
    page.on('filechooser', () => fileChoosers++)

    // A disabled field has pointer-events: none, so a real click never reaches the drop zone handler.
    await component.dropZone.dispatchEvent('click')
    await page.waitForChanges()

    expect(fileChoosers).toBe(0)
    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('should reject a drop', async ({ page }) => {
    await mount(page)
    const component = new DsFileUpload(page.locator('ds-file-upload'))
    const changeSpy = await component.el.spyOnEvent('dsChange')
    const addedSpy = await component.el.spyOnEvent('dsFilesAdded')

    await dropFiles(page, component, 'dropped.txt')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect(addedSpy).toHaveReceivedEventTimes(0)
    await component.assertHasNoFileList()
  })

  test('should accept a drop again once the fieldset is enabled', async ({ page }) => {
    await mount(page)
    const component = new DsFileUpload(page.locator('ds-file-upload'))
    const changeSpy = await component.el.spyOnEvent('dsChange')

    await page.locator('fieldset').evaluate((fieldset: HTMLFieldSetElement) => (fieldset.disabled = false))
    await page.waitForChanges()
    await dropFiles(page, component, 'dropped.txt')

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(component.fileList).toContainText('dropped.txt')
  })

  test('should open a file chooser on click without a disabled fieldset', async ({ page }) => {
    await mount(page, false)
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    const spy = await component.el.spyOnEvent('dsInputClick')

    await Promise.all([page.waitForEvent('filechooser'), component.dropZone.dispatchEvent('click')])

    await expect(spy).toHaveReceivedEventTimes(1)
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-file-upload name="field" label="Upload" ${attrs}></ds-file-upload>`, { disabledFieldset })

  test('should make the form invalid when required and empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required and a file is selected', async ({ page }) => {
    await mount(page, 'required')
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles(file('first.txt'))
    await page.waitForChanges()

    expect(await isFormValid(page)).toBe(true)
  })

  test('should become invalid again when the last file is removed', async ({ page }) => {
    await mount(page, 'required')
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles(file('first.txt'))
    await page.waitForChanges()
    await component.fileList.locator('li').first().locator('ds-button').click()
    await page.waitForChanges()

    expect(await isFormValid(page)).toBe(false)
  })

  test('should become invalid again when the value is cleared programmatically', async ({ page }) => {
    await mount(page, 'required')
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.input.setInputFiles(file('first.txt'))
    await page.waitForChanges()
    await component.el.evaluate((el: HTMLDsFileUploadElement) => (el.value = []))
    await page.waitForChanges()

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required, empty and disabled', async ({ page }) => {
    await mount(page, 'required disabled')
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    expect(await isFormValid(page)).toBe(true)
    await expect(component.el).toHaveAttribute('disabled', '')
  })

  test('should keep the form valid when required, empty and inside a disabled fieldset', async ({ page }) => {
    await mount(page, 'required', true)

    expect(await isFormValid(page)).toBe(true)
  })

  test('should reflect disabled set as property', async ({ page }) => {
    await mount(page, 'required')
    const component = new DsFileUpload(page.locator('ds-file-upload'))

    await component.el.evaluate((el: HTMLDsFileUploadElement) => (el.disabled = true))
    await page.waitForChanges()

    await expect(component.el).toHaveAttribute('disabled', '')
    expect(await isFormValid(page)).toBe(true)
  })

  test('should keep the form valid when required, empty and readonly', async ({ page }) => {
    await mount(page, 'required readonly')

    expect(await isFormValid(page)).toBe(true)
  })
})
