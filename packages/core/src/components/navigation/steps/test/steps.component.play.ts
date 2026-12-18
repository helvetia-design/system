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

    await expect(spy).toHaveReceivedEventTimes(0)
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

    await expect(spy).toHaveReceivedEventTimes(0)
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

    await expect(spy).toHaveReceivedEventTimes(1)
    await expect(spy).toHaveReceivedEventDetail({ value: 'b' })
  })

  test('emits dsChange on each step switch', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))
    const spy = await steps.el.spyOnEvent('dsChange')

    await steps.selectStep('b')
    await steps.selectStep('c')

    await expect(spy).toHaveReceivedEventTimes(2)
    await expect(spy).toHaveReceivedEventDetail({ value: 'c' })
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

    await expect(spy).toHaveReceivedEventTimes(0)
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

  test('ArrowUp moves to the previous step in vertical mode', async ({ page }) => {
    await page.mount(`<ds-steps vertical>${PANELS}</ds-steps>`)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('b')
    await page.keyboard.press('ArrowUp')

    await steps.assertStepSelected('a')
  })

  ;['disabled', 'hidden'].forEach(attr => {
    test(`ArrowRight skips a ${attr} step`, async ({ page }) => {
      await page.mount(`
        <ds-steps>
          <ds-step name="a" label="Cart"></ds-step>
          <ds-step name="b" label="Shipping" ${attr}></ds-step>
          <ds-step name="c" label="Payment"></ds-step>
          <ds-step-panel for="a">Content A</ds-step-panel>
          <ds-step-panel for="b">Content B</ds-step-panel>
          <ds-step-panel for="c">Content C</ds-step-panel>
        </ds-steps>
      `)
      const steps = new DsSteps(page.locator('ds-steps'))

      await steps.selectStep('a')
      await page.keyboard.press('ArrowRight')

      await steps.assertStepSelected('c')
      await steps.assertStepNotSelected('b')
    })
  })

  test('End and Home ignore disabled edge steps', async ({ page }) => {
    await page.mount(`
      <ds-steps value="b">
        <ds-step name="a" label="Cart" disabled></ds-step>
        <ds-step name="b" label="Shipping"></ds-step>
        <ds-step name="c" label="Payment"></ds-step>
        <ds-step name="d" label="Review" disabled></ds-step>
        <ds-step-panel for="a">Content A</ds-step-panel>
        <ds-step-panel for="b">Content B</ds-step-panel>
        <ds-step-panel for="c">Content C</ds-step-panel>
        <ds-step-panel for="d">Content D</ds-step-panel>
      </ds-steps>
    `)
    const steps = new DsSteps(page.locator('ds-steps'))

    await steps.selectStep('b')
    await page.keyboard.press('End')
    await steps.assertStepSelected('c')

    await page.keyboard.press('Home')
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

    await expect(spy).toHaveReceivedEventTimes(0)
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

const NAV = `
  <ds-steps label="Checkout">
    <ds-step name="first" label="Cart" done><a href="#first">Cart</a></ds-step>
    <ds-step name="second" label="Shipping" invalid><a href="#second" aria-current="step">Shipping</a></ds-step>
    <ds-step name="third" label="Payment"><a href="#third">Payment</a></ds-step>
  </ds-steps>
`

test.describe('ds-step parts (F1)', () => {
  test('exposes circle, label and connector parts', async ({ page }) => {
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)
    const step = page.locator('ds-step[name="a"]')

    await expect(step.locator('[part="circle"]')).toHaveCount(1)
    await expect(step.locator('[part="label"]')).toHaveCount(1)
    await expect(step.locator('[part="connector"]')).toHaveCount(1)
  })
})

test.describe('navigation variant — done and invalid colors (F4)', () => {
  test('done and invalid links use their own label color', async ({ page }) => {
    await page.mount(NAV)
    const color = (name: string) => page.locator(`ds-step[name="${name}"] a`).evaluate(el => getComputedStyle(el).color)

    const [done, invalid, base] = [await color('first'), await color('second'), await color('third')]
    expect(done).not.toBe(base)
    expect(invalid).not.toBe(base)
  })
})

test.describe('accessible names (F5, F6, F7)', () => {
  test('mobile panels tabs keep their accessible name', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await page.mount(`<ds-steps>${PANELS}</ds-steps>`)

    await expect(page.getByRole('tab', { name: 'Cart' })).toHaveCount(1)
    await expect(page.locator('ds-step[name="a"] [part="label"]')).not.toHaveCSS('display', 'none')
  })

  test('done and invalid status is part of the tab name', async ({ page }) => {
    await page.mount(`
      <ds-steps value="c">
        <ds-step name="a" label="Cart" done></ds-step>
        <ds-step name="b" label="Shipping" invalid></ds-step>
        <ds-step name="c" label="Payment"></ds-step>
        <ds-step-panel for="a">A</ds-step-panel>
        <ds-step-panel for="b">B</ds-step-panel>
        <ds-step-panel for="c">C</ds-step-panel>
      </ds-steps>
    `)

    // Chrome may insert a space before the comma where the status span starts
    await expect(page.getByRole('tab', { name: /^Cart ?, abgeschlossen$/ })).toHaveCount(1)
    await expect(page.getByRole('tab', { name: /^Shipping ?, Fehler$/ })).toHaveCount(1)
    await expect(page.getByRole('tab', { name: 'Payment', exact: true })).toHaveCount(1)
  })

  test('navigation list items expose the status text', async ({ page }) => {
    await page.mount(NAV)

    await expect(page.locator('ds-step[name="first"]')).toContainText('abgeschlossen')
    await expect(page.locator('ds-step[name="second"]')).toContainText('Fehler')
  })

  test('uses a "Schritt n" fallback (default language de) name and warns once for a label-less tab', async ({
    page,
  }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[ds-step]')) warnings.push(msg.text())
    })
    await page.mount(`
      <ds-steps>
        <ds-step name="a" label="Cart"></ds-step>
        <ds-step name="b"></ds-step>
        <ds-step-panel for="a">A</ds-step-panel>
        <ds-step-panel for="b">B</ds-step-panel>
      </ds-steps>
    `)

    await expect(page.getByRole('tab', { name: 'Schritt 2' })).toHaveCount(1)
    await page.locator('ds-step[name="b"]').evaluate(el => ((el as HTMLDsStepElement).done = true))
    await page.waitForChanges()
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('Schritt 2')
  })
})

test.describe('landmark and tablist names', () => {
  test('tablist is named from label', async ({ page }) => {
    await page.mount(`<ds-steps label="Checkout">${PANELS}</ds-steps>`)
    await expect(page.getByRole('tablist', { name: 'Checkout' })).toHaveCount(1)
  })

  test('navigation landmark falls back to a translated name', async ({ page }) => {
    await page.mount(NAV.replace(' label="Checkout"', ''))
    await expect(page.getByRole('navigation', { name: 'Schritte' })).toHaveCount(1)
  })

  test('warns when no navigation step has aria-current', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('aria-current')) warnings.push(msg.text())
    })
    await page.mount(`
      <ds-steps label="Checkout">
        <ds-step name="a" label="Cart"><a href="#a">Cart</a></ds-step>
      </ds-steps>
    `)
    await page.waitForChanges()
    expect(warnings).toHaveLength(1)
  })
})

test.describe('navigation variant — disabled (F13)', () => {
  const MOUNT = `
    <button id="before">Before</button>
    <ds-steps label="Checkout">
      <ds-step name="a" label="Cart"><a href="#a" aria-current="step">Cart</a></ds-step>
      <ds-step name="b" label="Shipping" disabled><a href="#b" tabindex="3">Shipping</a></ds-step>
      <ds-step name="c" label="Payment"><a href="#c">Payment</a></ds-step>
    </ds-steps>
  `

  test('disabled link is aria-disabled and out of the tab order', async ({ page }) => {
    await page.mount(MOUNT)
    const link = page.locator('ds-step[name="b"] a')

    await expect(link).toHaveAttribute('aria-disabled', 'true')
    await expect(link).toHaveAttribute('tabindex', '-1')
    await page.locator('#before').focus()
    await page.keyboard.press('Tab')
    await expect(page.locator('ds-step[name="a"] a')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('ds-step[name="c"] a')).toBeFocused()
  })

  test('clicking a disabled link does not navigate', async ({ page }) => {
    await page.mount(MOUNT)

    await page.locator('ds-step[name="b"] a').click({ force: true })

    expect(new URL(page.url()).hash).not.toBe('#b')
  })

  test('re-enabling restores the consumer attributes', async ({ page }) => {
    await page.mount(MOUNT)
    const step = page.locator('ds-step[name="b"]')
    const link = step.locator('a')

    await step.evaluate(el => ((el as HTMLDsStepElement).disabled = false))
    await page.waitForChanges()

    await expect(link).not.toHaveAttribute('aria-disabled', /.*/)
    await expect(link).toHaveAttribute('tabindex', '3')
    await link.click()
    expect(new URL(page.url()).hash).toBe('#b')
  })

  test('middle-clicking a disabled link does not open it in a new tab', async ({ page, context }) => {
    await page.mount(MOUNT)
    const link = page.locator('ds-step[name="b"] a')

    let openedPopup = false
    context.on('page', () => (openedPopup = true))
    await link.dispatchEvent('auxclick', { button: 1 })
    await page.waitForTimeout(100)

    expect(openedPopup).toBe(false)
  })

  test('reparenting without a re-render keeps the link disabled', async ({ page }) => {
    await page.mount(MOUNT)
    const link = page.locator('ds-step[name="b"] a')

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-steps')!)
    })
    await page.waitForChanges()

    await expect(link).toHaveAttribute('aria-disabled', 'true')
    await expect(link).toHaveAttribute('tabindex', '-1')
    await link.click({ force: true })
    expect(new URL(page.url()).hash).not.toBe('#b')
  })

  test('disables a link that replaces the originally slotted one', async ({ page }) => {
    await page.mount(MOUNT)
    const step = page.locator('ds-step[name="b"]')

    await page.evaluate(() => {
      const link = document.createElement('a')
      link.href = '#b'
      link.textContent = 'Shipping'
      document.querySelector('ds-step[name="b"]')!.replaceChildren(link)
    })
    await page.waitForChanges()

    const newLink = step.locator('a')
    await expect(newLink).toHaveAttribute('aria-disabled', 'true')
    await expect(newLink).toHaveAttribute('tabindex', '-1')
    await newLink.click({ force: true })
    expect(new URL(page.url()).hash).not.toBe('#b')
  })
})

test.describe('last visible step (F9)', () => {
  test('hides the connector of the last visible step when a later step is hidden', async ({ page }) => {
    await page.mount(`
      <ds-steps>
        <ds-step name="a" label="Cart"></ds-step>
        <ds-step name="b" label="Shipping"></ds-step>
        <ds-step name="c" label="Payment" hidden></ds-step>
        <ds-step-panel for="a">A</ds-step-panel>
        <ds-step-panel for="b">B</ds-step-panel>
      </ds-steps>
    `)

    await expect(page.locator('ds-step[name="b"] [part="connector"]')).toBeHidden()
    await expect(page.locator('ds-step[name="a"] [part="connector"]')).toBeVisible()
  })
})

test.describe('check icon color (F8)', () => {
  test('done circle passes its text token to the check icon', async ({ page }) => {
    await page.mount(`
      <ds-steps value="b" style="--steps-circle-color-text-done: rgb(255, 0, 0)">
        <ds-step name="a" label="Cart" done></ds-step>
        <ds-step name="b" label="Shipping"></ds-step>
        <ds-step-panel for="a">A</ds-step-panel>
        <ds-step-panel for="b">B</ds-step-panel>
      </ds-steps>
    `)
    const icon = page.locator('ds-step[name="a"] ds-icon')

    const iconColor = await icon.evaluate(el => getComputedStyle(el).getPropertyValue('--_icon-color').trim())
    expect(iconColor).toBe('rgb(255, 0, 0)')
  })
})

test.describe('RTL (F12)', () => {
  test('vertical label spacing uses the inline-start side', async ({ page }) => {
    await page.mount(`<div dir="rtl"><ds-steps vertical>${PANELS}</ds-steps></div>`)
    const label = page.locator('ds-step[name="a"] [part="label"]')

    await expect(label).toHaveCSS('margin-left', '0px')
    await expect(label).not.toHaveCSS('margin-right', '0px')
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
    await expect(spy).toHaveReceivedEventTimes(0)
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
    await expect(spy).toHaveReceivedEventTimes(0)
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
    await expect(spy).toHaveReceivedEventTimes(0)
  })
})
