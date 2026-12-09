import { DsSteps, expect, test } from '@helvetia-design/playwright'

const PANELS = `
  <ds-step name="a" label="Cart"></ds-step>
  <ds-step name="b" label="Shipping"></ds-step>
  <ds-step name="c" label="Payment"></ds-step>
  <ds-step-panel for="a">Content A</ds-step-panel>
  <ds-step-panel for="b">Content B</ds-step-panel>
  <ds-step-panel for="c">Content C</ds-step-panel>
`

test.describe('panels variant — initial state', () => {
  test('selects the first step by default', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.assertStepSelected('a')
    await steps.assertPanelVisible('a')
    await steps.assertPanelHidden('b')
    await steps.assertPanelHidden('c')
  })

  test('respects a preset value prop', async ({ page }) => {
    await page.mount(`<ds-steps value="b">${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.assertStepSelected('b')
    await steps.assertPanelHidden('a')
    await steps.assertPanelVisible('b')
  })

  test('keeps the panel of an explicitly set disabled step visible', async ({ page }) => {
    // Regression test: a consumer may set `value` to a step whose header
    // navigation is disabled (e.g. a wizard that only allows Back/Next
    // buttons, never clicking step headers) while still expecting that
    // step's own panel content to render. `updateChildren()` must not
    // null out an explicitly-set value just because its step is disabled —
    // that guard is unnecessary, since `activateStep()` already refuses to
    // move `value` onto a disabled step via user interaction, and the
    // initial auto-select in `setup()` never overrides an explicit value.
    await page.mount(`
      <ds-steps value="a">
        <ds-step name="a" label="Cart" disabled></ds-step>
        <ds-step name="b" label="Shipping"></ds-step>
        <ds-step-panel for="a">Content A</ds-step-panel>
        <ds-step-panel for="b">Content B</ds-step-panel>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.assertStepSelected('a')
    await steps.assertPanelVisible('a')
    await steps.assertPanelHidden('b')
  })

  test('skips disabled step when auto-selecting', async ({ page }) => {
    await page.mount(`
      <ds-steps>
        <ds-step name="a" label="Cart" disabled></ds-step>
        <ds-step name="b" label="Shipping"></ds-step>
        <ds-step name="c" label="Payment"></ds-step>
        <ds-step-panel for="a">Content A</ds-step-panel>
        <ds-step-panel for="b">Content B</ds-step-panel>
        <ds-step-panel for="c">Content C</ds-step-panel>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.assertStepSelected('b')
  })
})

test.describe('panels variant — interaction', () => {
  test('clicking a step shows its panel and hides the others', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('b')

    await steps.assertStepSelected('b')
    await steps.assertStepNotSelected('a')
    await steps.assertPanelVisible('b')
    await steps.assertPanelHidden('a')
    await steps.assertPanelHidden('c')
  })

  test('clicking the already selected step does not emit dsChange', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')

    await steps.selectStep('a')

    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('clicking a disabled step does nothing', async ({ page }) => {
    await page.mount(`
      <ds-steps>
        <ds-step name="a" label="Cart"></ds-step>
        <ds-step name="b" label="Shipping" disabled></ds-step>
        <ds-step-panel for="a">Content A</ds-step-panel>
        <ds-step-panel for="b">Content B</ds-step-panel>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')

    await steps.selectStep('b')

    expect(spy).toHaveReceivedEventTimes(0)
    await steps.assertStepSelected('a')
  })

  test('disabled selected step is skipped in tab order', async ({ page }) => {
    await page.mount(`
      <button id="before">Before</button>
      <ds-steps value="b">
        <ds-step name="a" label="Cart"></ds-step>
        <ds-step name="b" label="Shipping" disabled></ds-step>
        <ds-step-panel for="a">Content A</ds-step-panel>
        <ds-step-panel for="b">Content B</ds-step-panel>
      </ds-steps>
      <button id="after">After</button>
    `)

    await page.keyboard.press('Tab')
    await expect(page.locator('#before')).toBeFocused()

    // The disabled step header itself is skipped — but its panel is still
    // the active/visible one (see the "keeps the panel of an explicitly set
    // disabled step visible" test above) and, per the ARIA tabpanel pattern,
    // a visible ds-step-panel carries tabIndex=0 so it remains reachable.
    await page.keyboard.press('Tab')
    await expect(page.locator('ds-step[name="b"]')).not.toBeFocused()
    await expect(page.locator('ds-step-panel[for="b"]')).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(page.locator('#after')).toBeFocused()
  })
})

test.describe('panels variant — dsChange event', () => {
  test('emits dsChange with the selected step name', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')

    await steps.selectStep('b')

    expect(spy).toHaveReceivedEventTimes(1)
    expect(spy).toHaveReceivedEventDetail({ value: 'b' })
  })

  test('emits dsChange on each step switch', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')

    await steps.selectStep('b')
    await steps.selectStep('c')

    expect(spy).toHaveReceivedEventTimes(2)
    expect(spy).toHaveReceivedEventDetail({ value: 'c' })
  })
})

test.describe('panels variant — keyboard navigation', () => {
  test('ArrowRight moves to the next step', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('a')
    await page.keyboard.press('ArrowRight')

    await steps.assertStepSelected('b')
  })

  test('ArrowLeft moves to the previous step', async ({ page }) => {
    await page.mount(`<ds-steps value="b">${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('b')
    await page.keyboard.press('ArrowLeft')

    await steps.assertStepSelected('a')
  })

  test('Home moves to the first step', async ({ page }) => {
    await page.mount(`<ds-steps value="c">${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('c')
    await page.keyboard.press('Home')

    await steps.assertStepSelected('a')
  })

  test('End moves to the last step', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('a')
    await page.keyboard.press('End')

    await steps.assertStepSelected('c')
  })

  test('ArrowRight wraps from last to first', async ({ page }) => {
    await page.mount(`<ds-steps value="c">${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('c')
    await page.keyboard.press('ArrowRight')

    await steps.assertStepSelected('a')
  })

  test('ArrowLeft wraps from first to last', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('a')
    await page.keyboard.press('ArrowLeft')

    await steps.assertStepSelected('c')
  })

  test('Enter and Space on a focused step select it', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.step('b').focus()
    await page.keyboard.press('Enter')
    await steps.assertStepSelected('b')

    await steps.step('c').focus()
    await page.keyboard.press(' ')
    await steps.assertStepSelected('c')
  })

  test('Enter on a disabled step does nothing', async ({ page }) => {
    await page.mount(`
      <ds-steps>
        <ds-step name="a" label="Cart"></ds-step>
        <ds-step name="b" label="Shipping" disabled></ds-step>
        <ds-step-panel for="a">Content A</ds-step-panel>
        <ds-step-panel for="b">Content B</ds-step-panel>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')

    await steps.step('b').focus()
    await page.keyboard.press('Enter')

    expect(spy).toHaveReceivedEventTimes(0)
    await steps.assertStepSelected('a')
    await steps.assertStepNotSelected('b')
  })

  test('ArrowDown moves to next step in vertical mode', async ({ page }) => {
    await page.mount(`<ds-steps vertical>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('a')
    await page.keyboard.press('ArrowDown')

    await steps.assertStepSelected('b')
  })
})

test.describe('navigation variant', () => {
  test('does not emit dsChange when links are clicked', async ({ page }) => {
    await page.mount(`
      <ds-steps label="Checkout">
        <ds-step name="first" label="Cart"><a href="/first" aria-current="step">Cart</a></ds-step>
        <ds-step name="second" label="Shipping"><a href="/second">Shipping</a></ds-step>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')

    await steps.step('second').click()

    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('marks the step with aria-current as selected', async ({ page }) => {
    await page.mount(`
      <ds-steps label="Checkout">
        <ds-step name="first" label="Cart"><a href="/first" aria-current="step">Cart</a></ds-step>
        <ds-step name="second" label="Shipping"><a href="/second">Shipping</a></ds-step>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.assertStepSelected('first')
    await steps.assertStepNotSelected('second')
  })
})

test.describe('label', () => {
  test('names the tablist in panels mode', async ({ page }) => {
    await page.mount(`<ds-steps label="Checkout progress">${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await expect(steps.steplist).toHaveAttribute('role', 'tablist')
    await expect(steps.steplist).toHaveAttribute('aria-label', 'Checkout progress')
  })
})

test.describe('panels variant — ARIA wiring', () => {
  test('links each step to its panel', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    for (const name of ['a', 'b', 'c']) {
      const stepId = await steps.step(name).getAttribute('id')
      const panelId = await steps.panel(name).getAttribute('id')
      await expect(steps.step(name)).toHaveAttribute('id', /^ds-step-\d+$/)
      await expect(steps.panel(name)).toHaveAttribute('id', /^ds-step-panel-\d+$/)
      await expect(steps.step(name)).toHaveAttribute('aria-controls', panelId!)
      await expect(steps.panel(name)).toHaveAttribute('aria-labelledby', stepId!)
    }

    await expect(steps.panel('a')).toHaveAttribute('tabindex', '0')
    await expect(steps.panel('a')).not.toHaveAttribute('aria-hidden')
    for (const name of ['b', 'c']) {
      await expect(steps.panel(name)).toHaveAttribute('aria-hidden', 'true')
      await expect(steps.panel(name)).toHaveAttribute('tabindex', '-1')
    }
  })

  test('does not set aria-label on the tablist without a label', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await expect(steps.steplist).toHaveAttribute('role', 'tablist')
    await expect(steps.steplist).not.toHaveAttribute('aria-label')
  })
})

test.describe('navigation variant — aria-current changes', () => {
  const NAV = `
    <ds-steps label="Checkout">
      <ds-step name="a" label="Cart"><a href="/a" aria-current="step">Cart</a></ds-step>
      <ds-step name="b" label="Shipping"><a href="/b">Shipping</a></ds-step>
      <ds-step name="c" label="Payment"><a href="/c">Payment</a></ds-step>
    </ds-steps>
  `

  test('follows aria-current when a router moves it to another link', async ({ page }) => {
    await page.mount(NAV)
    const steps = new DsSteps(page.locator('ds-steps'))

    await page.evaluate(() => {
      document.querySelector('a[href="/a"]')!.removeAttribute('aria-current')
      document.querySelector('a[href="/c"]')!.setAttribute('aria-current', 'step')
    })

    await steps.assertStepSelected('c')
    await steps.assertStepNotSelected('a')
    await steps.assertStepFilled('a')
    await steps.assertStepFilled('b')
  })

  test('follows aria-current when a router replaces the link node', async ({ page }) => {
    await page.mount(NAV)
    const steps = new DsSteps(page.locator('ds-steps'))

    await page.evaluate(() => {
      const link = document.createElement('a')
      link.href = '/b'
      link.setAttribute('aria-current', 'step')
      link.textContent = 'Shipping'
      document.querySelector('a[href="/a"]')!.remove()
      document.querySelector('ds-step[name="b"]')!.replaceChildren(link)
    })

    await steps.assertStepSelected('b')
    await steps.assertStepNotSelected('a')
  })

  test('keeps following aria-current after being moved in the DOM', async ({ page }) => {
    await page.mount(NAV)
    const steps = new DsSteps(page.locator('ds-steps'))

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-steps')!)
    })
    await page.waitForChanges()
    await page.evaluate(() => {
      document.querySelector('a[href="/a"]')!.removeAttribute('aria-current')
      document.querySelector('a[href="/b"]')!.setAttribute('aria-current', 'step')
    })

    await steps.assertStepSelected('b')
  })
})

test.describe('hidden toggled at runtime', () => {
  test('renumbers steps and updates connector fill', async ({ page }) => {
    await page.mount(`
      <ds-steps label="Checkout">
        <ds-step name="a" label="Cart"><a href="/a">Cart</a></ds-step>
        <ds-step name="b" label="Shipping"><a href="/b">Shipping</a></ds-step>
        <ds-step name="c" label="Payment"><a href="/c" aria-current="step">Payment</a></ds-step>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))
    await steps.assertStepNumber('c', 3)

    await page.evaluate(() => {
      ;(document.querySelector('ds-step[name="a"]') as HTMLDsStepElement).hidden = true
    })

    await steps.assertStepNumber('b', 1)
    await steps.assertStepNumber('c', 2)
    await steps.assertStepFilled('b')
  })

  test('renumbers back to 1..n when the step is shown again', async ({ page }) => {
    await page.mount(`
      <ds-steps label="Checkout">
        <ds-step name="a" label="Cart" hidden><a href="/a">Cart</a></ds-step>
        <ds-step name="b" label="Shipping"><a href="/b">Shipping</a></ds-step>
        <ds-step name="c" label="Payment"><a href="/c" aria-current="step">Payment</a></ds-step>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))
    await steps.assertStepNumber('b', 1)

    await page.evaluate(() => {
      ;(document.querySelector('ds-step[name="a"]') as HTMLDsStepElement).hidden = false
    })

    await steps.assertStepNumber('a', 1)
    await steps.assertStepNumber('b', 2)
    await steps.assertStepNumber('c', 3)
    await steps.assertStepFilled('b')
  })

  test('skips a disabled step when the selected step is hidden', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')
    await steps.assertStepSelected('a')

    await page.evaluate(() => {
      ;(document.querySelector('ds-step[name="b"]') as HTMLDsStepElement).disabled = true
      ;(document.querySelector('ds-step[name="a"]') as HTMLDsStepElement).hidden = true
    })

    await steps.assertStepSelected('c')
    await steps.assertPanelVisible('c')
    await steps.assertPanelHidden('a')
    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('keeps value and shows no stale panel when no visible enabled step remains', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')
    await steps.assertStepSelected('a')

    await page.evaluate(() => {
      for (const name of ['b', 'c']) {
        ;(document.querySelector(`ds-step[name="${name}"]`) as HTMLDsStepElement).disabled = true
      }
      ;(document.querySelector('ds-step[name="a"]') as HTMLDsStepElement).hidden = true
    })

    await steps.assertPanelHidden('a')
    await steps.assertPanelHidden('b')
    await steps.assertPanelHidden('c')
    await expect(steps.el).toHaveAttribute('value', 'a')
    expect(spy).toHaveReceivedEventTimes(0)
  })

  test('follows aria-current changes made while detached', async ({ page }) => {
    await page.mount(`
      <ds-steps label="Checkout">
        <ds-step name="a" label="Cart"><a href="/a" aria-current="step">Cart</a></ds-step>
        <ds-step name="b" label="Shipping"><a href="/b">Shipping</a></ds-step>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))
    await steps.assertStepSelected('a')

    await page.evaluate(() => {
      const el = document.querySelector('ds-steps')!
      const parent = el.parentElement!
      el.remove()
      el.querySelector('a[href="/a"]')!.removeAttribute('aria-current')
      el.querySelector('a[href="/b"]')!.setAttribute('aria-current', 'step')
      parent.appendChild(el)
    })

    await steps.assertStepSelected('b')
  })

  test('moves value to the first visible enabled step when the selected step is hidden', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')
    await steps.assertStepSelected('a')

    await page.evaluate(() => {
      ;(document.querySelector('ds-step[name="a"]') as HTMLDsStepElement).hidden = true
    })

    await steps.assertStepSelected('b')
    await steps.assertPanelVisible('b')
    await steps.assertPanelHidden('a')
    expect(spy).toHaveReceivedEventTimes(0)
  })
})
