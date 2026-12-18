import { DsCounter, DsPage, expect, getFormEntries, isFormValid, mountInForm, test } from '@helvetia-design/playwright'

test.describe('events', () => {
  test('fires dsInput, dsChange, dsIncrease on increase click', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="3"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    const inputSpy = await counter.el.spyOnEvent('dsInput')
    const changeSpy = await counter.el.spyOnEvent('dsChange')
    const increaseSpy = await counter.el.spyOnEvent('dsIncrease')
    const decreaseSpy = await counter.el.spyOnEvent('dsDecrease')

    await counter.increase()

    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail(4)
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(4)
    await expect(increaseSpy).toHaveReceivedEventTimes(1)
    await expect(increaseSpy).toHaveReceivedEventDetail(4)
    await expect(decreaseSpy).toHaveReceivedEventTimes(0)
  })

  test('fires dsInput, dsChange, dsDecrease on decrease click', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="3"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    const inputSpy = await counter.el.spyOnEvent('dsInput')
    const changeSpy = await counter.el.spyOnEvent('dsChange')
    const decreaseSpy = await counter.el.spyOnEvent('dsDecrease')
    const increaseSpy = await counter.el.spyOnEvent('dsIncrease')

    await counter.decrease()

    await expect(inputSpy).toHaveReceivedEventTimes(1)
    await expect(inputSpy).toHaveReceivedEventDetail(2)
    await expect(changeSpy).toHaveReceivedEventTimes(1)
    await expect(changeSpy).toHaveReceivedEventDetail(2)
    await expect(decreaseSpy).toHaveReceivedEventTimes(1)
    await expect(decreaseSpy).toHaveReceivedEventDetail(2)
    await expect(increaseSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('boundaries', () => {
  test('does not emit when clicking increase at max', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="10" min="0" max="10"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    const changeSpy = await counter.el.spyOnEvent('dsChange')

    await expect(counter.increaseButton).toHaveAttribute('disabled', '')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await counter.assertValue('10')
  })

  test('does not emit when clicking decrease at min', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="0" min="0" max="10"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    const changeSpy = await counter.el.spyOnEvent('dsChange')

    await expect(counter.decreaseButton).toHaveAttribute('disabled', '')
    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await counter.assertValue('0')
  })

  test('does not emit when pressing ArrowUp at max', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="10" min="0" max="10"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    const inputSpy = await counter.el.spyOnEvent('dsInput')
    const changeSpy = await counter.el.spyOnEvent('dsChange')
    const increaseSpy = await counter.el.spyOnEvent('dsIncrease')

    await counter.decreaseButton.evaluate(el => (el.shadowRoot?.querySelector('button') as HTMLElement)?.focus())
    await page.keyboard.press('ArrowUp')
    await counter.el.evaluate(() => new Promise<void>(resolve => setTimeout(resolve, 0)))

    await expect(inputSpy).toHaveReceivedEventTimes(0)
    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect(increaseSpy).toHaveReceivedEventTimes(0)
    await counter.assertValue('10')
  })

  test('does not emit when pressing ArrowDown at min', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="0" min="0" max="10"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    const inputSpy = await counter.el.spyOnEvent('dsInput')
    const changeSpy = await counter.el.spyOnEvent('dsChange')
    const decreaseSpy = await counter.el.spyOnEvent('dsDecrease')

    await counter.increaseButton.evaluate(el => (el.shadowRoot?.querySelector('button') as HTMLElement)?.focus())
    await page.keyboard.press('ArrowDown')
    await counter.el.evaluate(() => new Promise<void>(resolve => setTimeout(resolve, 0)))

    await expect(inputSpy).toHaveReceivedEventTimes(0)
    await expect(changeSpy).toHaveReceivedEventTimes(0)
    await expect(decreaseSpy).toHaveReceivedEventTimes(0)
    await counter.assertValue('0')
  })

  test('clamps out-of-range value to max on connect', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="42" min="0" max="10"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))

    await counter.assertValue('10')
  })

  test('clamps an out-of-range value assigned at runtime to max', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="3" min="0" max="10"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))

    await counter.el.evaluate(el => {
      ;(el as any).value = 9999
    })
    await page.waitForChanges()

    await counter.assertValue('10')
  })
})

test.describe('step overshoot', () => {
  test('clamps to max when the next step would exceed it', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="9" step="2" min="0" max="10"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    const changeSpy = await counter.el.spyOnEvent('dsChange')

    await counter.increase()

    await counter.assertValue('10')
    await expect(changeSpy).toHaveReceivedEventDetail(10)
  })

  test('clamps to min when the next step would go below it', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="1" step="2" min="0" max="10"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    const changeSpy = await counter.el.spyOnEvent('dsChange')

    await counter.decrease()

    await counter.assertValue('0')
    await expect(changeSpy).toHaveReceivedEventDetail(0)
  })
})

test.describe('empty value assigned at runtime', () => {
  // A counter can never be empty (see the `value` prop doc): unlike the out-of-range-at-mount case above,
  // this covers a framework binding writing an empty value onto an already-connected instance — e.g.
  // Angular's `FormControl.reset()`, which calls `writeValue(null)` straight through onto the `value`
  // property.
  for (const emptyValue of ['null', 'undefined', 'NaN']) {
    test(`resolves ${emptyValue} to min`, async ({ page }) => {
      await page.mount(`<ds-counter label="Label" min="2" max="10" value="5"></ds-counter>`)
      const counter = new DsCounter(page.locator('ds-counter'))

      await counter.el.evaluate((el, value) => {
        ;(el as any).value = value === 'null' ? null : value === 'undefined' ? undefined : Number.NaN
      }, emptyValue)
      await page.waitForChanges()

      await counter.assertValue('2')
    })
  }
})

test.describe('decimal precision', () => {
  test('three increases of 0.1 from 0 land exactly on 0.3', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="0" min="0" max="1" step="0.1"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))

    await counter.increase()
    await counter.increase()
    await counter.increase()

    await counter.assertValue('0.3')
  })
})

const dispatchKeydown = (counter: DsCounter, key: string) =>
  counter.counter.evaluate((el, key) => {
    const ev = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    el.dispatchEvent(ev)
    return ev.defaultPrevented
  }, key)

for (const attr of ['disabled', 'readonly']) {
  test.describe(`${attr} interaction`, () => {
    test(`does not emit or change the value on ArrowUp and ArrowDown when ${attr}`, async ({ page }) => {
      await page.mount(`<ds-counter label="Label" value="5" ${attr}></ds-counter>`)
      const counter = new DsCounter(page.locator('ds-counter'))
      const changeSpy = await counter.el.spyOnEvent('dsChange')
      const inputSpy = await counter.el.spyOnEvent('dsInput')

      await counter.assertToBeDisabled()
      expect(await dispatchKeydown(counter, 'ArrowUp')).toBe(false)
      expect(await dispatchKeydown(counter, 'ArrowDown')).toBe(false)
      await page.waitForChanges()

      await expect(changeSpy).toHaveReceivedEventTimes(0)
      await expect(inputSpy).toHaveReceivedEventTimes(0)
      await counter.assertValue('5')
    })

    test(`does not emit when the step buttons are clicked while ${attr}`, async ({ page }) => {
      await page.mount(`<ds-counter label="Label" value="5" ${attr}></ds-counter>`)
      const counter = new DsCounter(page.locator('ds-counter'))
      const changeSpy = await counter.el.spyOnEvent('dsChange')

      await counter.increaseButton.dispatchEvent('click')
      await counter.decreaseButton.dispatchEvent('click')
      await page.waitForChanges()

      await expect(changeSpy).toHaveReceivedEventTimes(0)
      await counter.assertValue('5')
    })
  })
}

test.describe('disabled', () => {
  test('should not submit its value when disabled is set as property', async ({ page }) => {
    await page.mount(`<form><ds-counter name="quantity" label="Quantity" value="3"></ds-counter></form>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    expect(await getFormEntries(page)).toContainEqual(['quantity', expect.anything()])

    await counter.el.evaluate((el: HTMLDsCounterElement) => (el.disabled = true))
    await page.waitForChanges()

    expect(await getFormEntries(page)).not.toContainEqual(['quantity', expect.anything()])
  })

  test('should be disabled and not submit its value inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-counter name="quantity" label="Quantity" value="3"></ds-counter></fieldset></form>`,
    )
    const counter = new DsCounter(page.locator('ds-counter'))

    await counter.assertToBeDisabled()
    expect(await getFormEntries(page)).not.toContainEqual(['quantity', expect.anything()])

    await page.locator('form > fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    expect(await getFormEntries(page)).toContainEqual(['quantity', expect.anything()])
  })
})

test.describe('invalid step', () => {
  for (const step of ['0', '-2']) {
    test(`falls back to a step of 1 and warns once for step="${step}"`, async ({ page }) => {
      const warnings: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'warning' && msg.text().includes('[ds-counter]')) warnings.push(msg.text())
      })
      await page.mount(`<ds-counter label="Label" value="3" step="${step}"></ds-counter>`)
      const counter = new DsCounter(page.locator('ds-counter'))

      await counter.increase()
      await counter.increase()

      await counter.assertValue('5')
      expect(warnings).toHaveLength(1)
    })
  }
})

test.describe('keyboard', () => {
  test('ArrowUp increases the value', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="3"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    await counter.increaseButton.evaluate(el => (el.shadowRoot?.querySelector('button') as HTMLElement)?.focus())

    await page.keyboard.press('ArrowUp')
    await page.waitForChanges()

    await counter.assertValue('4')
  })

  test('ArrowDown decreases the value', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="3"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    await counter.increaseButton.evaluate(el => (el.shadowRoot?.querySelector('button') as HTMLElement)?.focus())

    await page.keyboard.press('ArrowDown')
    await page.waitForChanges()

    await counter.assertValue('2')
  })
})

test.describe('focus coalescing', () => {
  test('does not emit dsBlur when tabbing between the two buttons', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" value="3"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))
    const focusSpy = await counter.el.spyOnEvent('dsFocus')
    const blurSpy = await counter.el.spyOnEvent('dsBlur')

    await counter.decreaseButton.evaluate(el => (el.shadowRoot?.querySelector('button') as HTMLElement)?.focus())
    await page.keyboard.press('Tab')
    await page.waitForChanges()

    await expect(focusSpy).toHaveReceivedEventTimes(2)
    await expect(blurSpy).toHaveReceivedEventTimes(0)
  })

  test('emits dsBlur once when focus leaves the widget entirely', async ({ page }) => {
    await page.mount(`
      <ds-counter label="Label" value="3"></ds-counter>
      <button data-testid="outside">Outside</button>
    `)
    const counter = new DsCounter(page.locator('ds-counter'))
    const blurSpy = await counter.el.spyOnEvent('dsBlur')

    await counter.increaseButton.evaluate(el => (el.shadowRoot?.querySelector('button') as HTMLElement)?.focus())
    await page.getByTestId('outside').focus()
    await page.waitForChanges()

    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })
})

test.describe('form reset', () => {
  test('resets to initial value', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-counter name="quantity" label="Quantity" value="3"></ds-counter>
        <button type="reset" data-testid="reset">Reset</button>
      </form>
    `)
    const counter = new DsCounter(page.locator('ds-counter'))

    await counter.increase()
    await counter.increase()
    await counter.assertValue('5')

    await page.getByTestId('reset').click()
    await page.waitForChanges()
    await counter.assertValue('3')
  })
})

test.describe('required attribute', () => {
  test('should treat required="false" as false', async ({ page }) => {
    await page.mount(`<ds-counter label="Label" required="false"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))

    await expect(counter.el).toHaveJSProperty('required', false)
  })
})

test.describe('semantics', () => {
  test('should render a labelled group with a polite live value', async ({ page }) => {
    await page.mount(`<ds-counter label="Quantity" value="3"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))

    const group = counter.el.getByRole('group', { name: 'Quantity' })
    await expect(group).toHaveAttribute('aria-labelledby', 'label')
    await expect(counter.el.getByTestId('ds-counter-value')).toHaveAttribute('aria-live', 'polite')
  })

  test('should keep the group role and description link without a label', async ({ page }) => {
    await page.mount(`<ds-counter description="Anzahl Artikel" value="3"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))

    await expect(counter.el.getByRole('group')).toHaveCount(1)
    await expect(counter.el.getByRole('group')).toHaveAttribute('aria-describedby', 'description')
  })
})

test.describe('label styling', () => {
  test('should style the legend like the label of a ds-radio-group', async ({ page }) => {
    await page.mount(`
      <ds-counter label="Quantity" value="3"></ds-counter>
      <ds-radio-group label="Quantity"><ds-radio value="a" label="A"></ds-radio></ds-radio-group>
    `)
    const read = (host: string) =>
      page
        .locator(host)
        .locator('legend')
        .evaluate(el => {
          const s = getComputedStyle(el)
          return { fontSize: s.fontSize, fontWeight: s.fontWeight, lineHeight: s.lineHeight }
        })

    expect(await read('ds-counter')).toEqual(await read('ds-radio-group'))
  })
})

test.describe('button names', () => {
  test('should not expose empty status nodes in the group', async ({ page }) => {
    await page.mount(`<ds-counter label="Quantity" value="3"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))

    await expect(counter.el.getByRole('status')).toHaveCount(0)
    expect(await counter.el.ariaSnapshot()).not.toContain('status')
  })
})

test.describe('motion', () => {
  test('under reduced motion a step renders a single value node in the next frame', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`<ds-counter label="Label" value="3"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))

    await counter.increase()

    expect(await counter.valueNodesNextFrame()).toBe(1)
  })

  test('follows an overridden --counter-value-animation-duration, not the moderate alias', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.mount(
      `<ds-counter label="Label" value="3" style="--counter-value-animation-duration: 0ms"></ds-counter>`,
    )
    const counter = new DsCounter(page.locator('ds-counter'))

    await counter.increase()

    expect(await counter.valueNodesNextFrame()).toBe(1)
  })
})

test.describe('inverted range', () => {
  test('does not recurse when min is raised above max at runtime', async ({ page }) => {
    const errors: string[] = []
    page.on('console', m => m.type() === 'error' && errors.push(m.text()))
    page.on('pageerror', e => errors.push(e.message))
    await page.mount(`<ds-counter label="Label" min="0" max="10" value="5"></ds-counter>`)
    const counter = new DsCounter(page.locator('ds-counter'))

    await counter.el.evaluate((el: HTMLDsCounterElement) => {
      el.min = 20
    })
    await page.waitForChanges()
    await counter.el.evaluate((el: HTMLDsCounterElement) => {
      el.max = 30
    })
    await page.waitForChanges()

    expect(errors).toEqual([])
    await expect(counter.el).toHaveJSProperty('value', 20)
  })
})

test.describe('native validation', () => {
  const mount = (page: DsPage, attrs: string, disabledFieldset = false) =>
    mountInForm(page, `<ds-counter name="field" label="Label" ${attrs}></ds-counter>`, { disabledFieldset })

  test('should keep the form valid when required, because a counter is never empty', async ({ page }) => {
    await mount(page, 'required')

    expect(await isFormValid(page)).toBe(true)
  })
})
