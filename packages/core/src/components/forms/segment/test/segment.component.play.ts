import {
  DsPage,
  DsSegment,
  expect,
  getFormEntries,
  isFormValid,
  mountInForm,
  resetForm,
  test,
} from '@helvetia-design/playwright'

const ITEMS = `
  <ds-segment-item value="apple" label="Apple"></ds-segment-item>
  <ds-segment-item value="strawberry" label="Strawberry"></ds-segment-item>
  <ds-segment-item value="banana" label="Banana"></ds-segment-item>
`

test.describe('dsChange', () => {
  test('should fire dsChange with the selected value', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const changeSpy = await segment.el.spyOnEvent('dsChange')

    await segment.select('apple')

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('apple')
  })

  test('should fire dsChange when switching selection', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const changeSpy = await segment.el.spyOnEvent('dsChange')

    await segment.select('strawberry')

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail('strawberry')
  })

  test('should not fire dsChange when disabled', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple" disabled>${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const changeSpy = await segment.el.spyOnEvent('dsChange')

    await segment.itemInput('strawberry').click({ force: true })

    await segment.assertToBeDisabled()
    await segment.assertSelectedValue('apple')
    await expect(segment.el).toHaveJSProperty('value', 'apple')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('allowEmptySelection', () => {
  test('should deselect when clicking the selected item', async ({ page }) => {
    await page.mount(
      `<ds-segment name="fruits" label="Fruits" value="apple" allow-empty-selection>${ITEMS}</ds-segment>`,
    )
    const segment = new DsSegment(page.locator('ds-segment'))
    const changeSpy = await segment.el.spyOnEvent('dsChange')

    await segment.select('apple')

    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await segment.assertNoSelection()
  })

  test('should not deselect without allowEmptySelection', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const changeSpy = await segment.el.spyOnEvent('dsChange')

    await segment.select('apple')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await segment.assertSelectedValue('apple')
  })
})

test.describe('value', () => {
  test('should pre-select the item matching the value prop', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="strawberry">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.assertSelectedValue('strawberry')
  })

  test('should have no selection when no value is set', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.assertNoSelection()
  })
})

test.describe('iconOnly', () => {
  test('should name an icon-only item by its label and description', async ({ page }) => {
    await page.mount(`
      <ds-segment name="payment" label="Payment" icon-only>
        <ds-segment-item value="card" label="Card" description="Pay by card" icon="edit"></ds-segment-item>
        <ds-segment-item value="invoice" label="Invoice" icon="edit"></ds-segment-item>
      </ds-segment>
    `)
    const segment = new DsSegment(page.locator('ds-segment'))

    await expect(segment.itemLabel('card')).toHaveAttribute('aria-label', 'Card, Pay by card')
    await expect(segment.itemLabel('card')).toHaveAttribute('title', 'Card, Pay by card')
    await expect(segment.itemLabel('invoice')).toHaveAttribute('aria-label', 'Invoice')
    await expect(segment.itemLabel('invoice')).toHaveAttribute('title', 'Invoice')
  })
})

test.describe('pill', () => {
  test('should draw the selection with the pill only while an item is selected', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const group = segment.el.locator('#group')

    await expect(group).toHaveClass(/has-pill/)

    await segment.el.evaluate((el: HTMLDsSegmentElement) => (el.value = undefined))
    await page.waitForChanges()

    await expect(group).not.toHaveClass(/has-pill/)
  })

  test('should keep the label drawing the selection while the segment has no layout', async ({ page }) => {
    await page.mount(`<div hidden><ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment></div>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const group = segment.el.locator('#group')

    await expect(group).not.toHaveClass(/has-pill/)

    await page.locator('div[hidden]').evaluate(el => el.removeAttribute('hidden'))

    await expect(group).toHaveClass(/has-pill/)
  })
})

test.describe('disabled', () => {
  test('all inputs should be disabled', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits" disabled>${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.assertToBeDisabled()
  })

  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment></form>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    expect(await getFormEntries(page)).toEqual([['fruits', 'apple']])

    await segment.el.evaluate((el: HTMLDsSegmentElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment></fieldset></form>`,
    )
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.assertToBeDisabled()
    expect(await getFormEntries(page)).toEqual([])

    await page.locator('form > fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['fruits', 'apple']])
  })
})

test.describe('readonly', () => {
  test('should keep the native selection in sync with value on click', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple" readonly>${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const changeSpy = await segment.el.spyOnEvent('dsChange')

    await segment.select('strawberry')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await segment.assertSelectedValue('apple')
    await expect(segment.itemInput('strawberry')).not.toBeChecked()
  })

  test('should keep the native selection in sync with value on arrow keys', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple" readonly>${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const changeSpy = await segment.el.spyOnEvent('dsChange')

    await segment.itemInput('apple').focus()
    await page.keyboard.press('ArrowRight')

    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await segment.assertSelectedValue('apple')
    await expect(segment.itemInput('strawberry')).not.toBeChecked()
  })
})

test.describe('dsBlur', () => {
  test('should fire dsBlur once focus leaves the segment entirely', async ({ page }) => {
    await page.mount(
      `<ds-segment name="fruits" label="Fruits">${ITEMS}</ds-segment><button data-testid="outside">Outside</button>`,
    )
    const segment = new DsSegment(page.locator('ds-segment'))
    const blurSpy = await segment.el.spyOnEvent('dsBlur')

    await segment.itemInput('apple').focus()
    await page.getByTestId('outside').focus()

    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })

  test('should not fire dsBlur when focus moves between sibling items', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const blurSpy = await segment.el.spyOnEvent('dsBlur')

    await segment.itemInput('apple').focus()
    await page.keyboard.press('ArrowDown')

    await expect(blurSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('dsFocus', () => {
  test('should fire dsFocus once when focus enters the segment', async ({ page }) => {
    await page.mount(
      `<button data-testid="before">Before</button><ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment><button data-testid="after">After</button>`,
    )
    const segment = new DsSegment(page.locator('ds-segment'))
    const focusSpy = await segment.el.spyOnEvent('dsFocus')

    await page.getByTestId('before').focus()
    await page.keyboard.press('Tab')
    await expect(focusSpy).toHaveReceivedEventTimes(1)

    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(segment.itemInput('banana')).toBeFocused()
    await expect(focusSpy).toHaveReceivedEventTimes(1)

    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(focusSpy).toHaveReceivedEventTimes(2)
  })
})

test.describe('form reset', () => {
  test('should reset to initial value', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.select('strawberry')
    await segment.assertSelectedValue('strawberry')

    await page.getByTestId('reset').click()
    await segment.assertSelectedValue('apple')
  })

  test('should reset to no selection when initially empty', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-segment name="fruits" label="Fruits">${ITEMS}</ds-segment>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.select('banana')
    await segment.assertSelectedValue('banana')

    await page.getByTestId('reset').click()
    await segment.assertNoSelection()
  })
})

test.describe('without ResizeObserver', () => {
  test('renders without throwing', async ({ page }) => {
    await page.addInitScript(() => {
      delete (window as any).ResizeObserver
    })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })

    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.assertSelectedValue('apple')
    expect(errors).toEqual([])
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-segment label="Label" required="false">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))

    await expect(segment.el).toHaveJSProperty('required', false)
  })
})

test.describe('native form', () => {
  const mount = (page: DsPage, attributes = '') =>
    page.mount(
      `<form><ds-segment ${attributes} name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment></form>`,
    )

  test('should submit the selected value after user input', async ({ page }) => {
    await mount(page)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.select('strawberry')

    expect(await getFormEntries(page)).toEqual([['fruits', 'strawberry']])
  })

  test('should submit after a programmatic value change', async ({ page }) => {
    await mount(page)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.el.evaluate((el: HTMLDsSegmentElement) => {
      el.value = 'banana'
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['fruits', 'banana']])
  })

  test('should submit no entry after deselecting with allowEmptySelection', async ({ page }) => {
    await mount(page, 'allow-empty-selection')
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.select('apple')

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should submit no entry after a programmatic value = undefined', async ({ page }) => {
    await mount(page)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.el.evaluate((el: HTMLDsSegmentElement) => {
      el.value = undefined
    })
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should submit the initial value after form.reset()', async ({ page }) => {
    await mount(page)
    const segment = new DsSegment(page.locator('ds-segment'))

    await segment.select('strawberry')
    await resetForm(page)
    await page.waitForChanges()

    expect(await getFormEntries(page)).toEqual([['fruits', 'apple']])
  })
})

test.describe('item badge', () => {
  // seam 17
  test('renders a ds-badge after the label inside the radio name', async ({ page }) => {
    await page.mount(`<ds-segment name="mail" label="Mail">
      <ds-segment-item value="inbox" label="Inbox" badge="3" badge-label="3 unread"></ds-segment-item>
      <ds-segment-item value="sent" label="Sent"></ds-segment-item>
    </ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))

    await expect(segment.itemBadge('inbox')).toBeVisible()
    await expect(segment.itemBadge('sent')).toHaveCount(0)
    await segment.assertBadgeAfterLabel('inbox')
    await expect(segment.itemInput('inbox')).toHaveAccessibleName(/^Inbox 3 unread/)
  })

  test('iconOnly: the item aria-label includes the badge label', async ({ page }) => {
    await page.mount(`<ds-segment name="mail" label="Mail" icon-only>
      <ds-segment-item value="inbox" label="Inbox" icon="message" badge="3" badge-label="3 unread"></ds-segment-item>
    </ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))

    await expect(segment.itemInput('inbox')).toHaveAccessibleName(/^Inbox.*3 unread/)
  })

  test('a 3-digit badge stays inline and never overlaps the label text', async ({ page }) => {
    await page.mount(`<ds-segment name="mail" label="Mail">
      <ds-segment-item value="inbox" label="Inbox" badge="120" badge-label="120 unread"></ds-segment-item>
      <ds-segment-item value="sent" label="Sent"></ds-segment-item>
    </ds-segment>`)

    await new DsSegment(page.locator('ds-segment')).assertBadgeAfterLabel('inbox')
  })
})

test.describe('layout', () => {
  test('three short items stay horizontal at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))

    await expect(segment.el).not.toHaveClass(/is-auto-vertical/)
    expect(await segment.el.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  })
})

test.describe('motion', () => {
  test('focus ring uses the move easing', async ({ page }) => {
    await page.mount(`<ds-segment name="fruits" label="Fruits">${ITEMS}</ds-segment>`)
    const segment = new DsSegment(page.locator('ds-segment'))
    const [actual, move] = await segment.el.evaluate(el => {
      const input = el.querySelector('input') ?? el.shadowRoot?.querySelector('input')
      const probe = document.createElement('div')
      probe.style.transitionTimingFunction = 'var(--ds-alias-motion-easing-move)'
      el.appendChild(probe)
      const move = getComputedStyle(probe).transitionTimingFunction
      probe.remove()
      return [getComputedStyle(input!).transitionTimingFunction, move]
    })
    expect(actual).toBe(move)
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-segment name="field" label="Label" ${attrs}>${ITEMS}</ds-segment>`, { disabledFieldset })

  test('should make the form invalid when required and empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(false)
  })

  test('should keep the form valid when required and filled', async ({ page }) => {
    await mount(page, 'required value="apple"')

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

test.describe('forced colors', () => {
  test('should paint the selected item with Highlight and HighlightText', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<ds-segment name="fruits" label="Fruits" value="apple">${ITEMS}</ds-segment>`)
    await page.waitForChanges()

    const colors = await page.evaluate(() => {
      const probe = (prop: 'backgroundColor' | 'color', value: string) => {
        const el = document.createElement('i')
        el.style[prop] = value
        document.body.append(el)
        const resolved = getComputedStyle(el)[prop]
        el.remove()
        return resolved
      }
      const label = document.querySelector('ds-segment')!.shadowRoot!.querySelector('label:has(input:checked)')!
      const pill = document.querySelector('ds-segment')!.shadowRoot!.querySelector('#pill, label.is-selected')!
      const target = getComputedStyle(pill.id === 'pill' ? pill : label)
      return {
        highlight: probe('backgroundColor', 'Highlight'),
        highlightText: probe('color', 'HighlightText'),
        pillBackground: target.backgroundColor,
        labelColor: getComputedStyle(label).color,
      }
    })

    expect(colors.pillBackground).toBe(colors.highlight)
    expect(colors.labelColor).toBe(colors.highlightText)
  })
})
