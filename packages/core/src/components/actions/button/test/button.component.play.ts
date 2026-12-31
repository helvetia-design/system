import { BUTTON_COLORS } from '../button.interfaces'
import {
  DsBadge,
  DsButton,
  DsPage,
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  getFormEntries,
  test,
} from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should not render a download attribute on a link without download', async ({ page }) => {
    await page.mount(`
      <ds-button href="/target">Open</ds-button>
    `)

    await expect(page.locator('ds-button a')).not.toHaveAttribute('download')
  })

  test('should render the download attribute on a link with download', async ({ page }) => {
    await page.mount(`
      <ds-button href="/file.pdf" download="file.pdf">Download</ds-button>
    `)

    await expect(page.locator('ds-button a')).toHaveAttribute('download', 'file.pdf')
  })

  test('should render an empty download attribute on a link with a bare download', async ({ page }) => {
    await page.mount(`
      <ds-button href="/file.pdf" download>Download</ds-button>
    `)

    await expect(page.locator('ds-button a')).toHaveAttribute('download', '')
  })

  for (const [attrs, ariaDisabled] of [
    ['', 'false'],
    ['disabled', 'true'],
    ['disabled-interactive', 'true'],
    ['loading', 'true'],
  ]) {
    test(`should not render type or disabled on a link and still block it (${attrs || 'enabled'})`, async ({
      page,
    }) => {
      await page.mount(`
        <ds-button href="#target" ${attrs}>Open</ds-button>
      `)
      const link = page.locator('ds-button a')

      await expect(link).not.toHaveAttribute('type')
      await expect(link).not.toHaveAttribute('disabled')
      await expect(link).toHaveAttribute('aria-disabled', ariaDisabled)
    })
  }

  for (const attrs of ['disabled', 'loading']) {
    test(`should look ${attrs} on a link like on a button`, async ({ page }) => {
      await page.mount(`
        <ds-button id="link" href="#target" ${attrs}>Open</ds-button>
        <ds-button id="button" ${attrs}>Open</ds-button>
      `)

      await expectSameComputedStyle(page.locator('#link a'), page.locator('#button button'), [
        'color',
        'background-color',
        'border-top-color',
        'cursor',
      ])
    })
  }

  for (const activation of ['click', 'Enter']) {
    test(`should not navigate or emit when a disabled link is activated (${activation})`, async ({ page }) => {
      await page.mount(`
        <ds-button href="#target" disabled>Open</ds-button>
      `)
      const dsButton = new DsButton(page.locator('ds-button'))
      const link = page.locator('ds-button a')
      const clickSpy = await dsButton.el.spyOnEvent('dsClick')
      const navigateSpy = await dsButton.el.spyOnEvent('dsNavigate')
      const urlBefore = page.url()

      // pointer-events: none sends a mouse click to the host, so activate the link itself
      if (activation === 'click') {
        await link.evaluate((el: HTMLAnchorElement) => el.click())
      } else {
        await link.focus()
        await page.keyboard.press('Enter')
      }

      expect(page.url()).toBe(urlBefore)
      await expect(clickSpy).toHaveReceivedEventTimes(0)
      await expect(navigateSpy).toHaveReceivedEventTimes(0)
    })
  }

  for (const align of ['', 'align="left"']) {
    test(`should start-align column group buttons (${align || 'no align'})`, async ({ page }) => {
      await page.mount(`
        <ds-button-group direction="column" ${align}>
          <ds-button>Short</ds-button>
          <ds-brand-button>A longer brand button</ds-brand-button>
        </ds-button-group>
      `)

      const group = (await page.locator('ds-button-group').boundingBox())!
      for (const button of await page.locator('ds-button-group > ds-button, ds-button-group > ds-brand-button').all()) {
        expect((await button.boundingBox())!.x).toBe(group.x)
      }
    })
  }

  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-button>Click me</ds-button>
    `)

    const dsButton = new DsButton(page.locator('ds-button'))

    await dsButton.assertToBeVisible()
    await dsButton.assertToContainText('Click me')
  })

  test('should fire dsClick event', async ({ page }) => {
    await page.mount(`
      <ds-button>Click me</ds-button>
    `)

    const dsButton = new DsButton(page.locator('ds-button'))
    const spy = await dsButton.el.spyOnEvent('dsClick')

    await dsButton.click()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('should emit dsNavigate with an href', async ({ page }) => {
    await page.mount(`
      <ds-button href="#target">Open</ds-button>
    `)

    const dsButton = new DsButton(page.locator('ds-button'))
    const spy = await dsButton.el.spyOnEvent('dsNavigate')

    await dsButton.click()

    await expect(spy).toHaveReceivedEventTimes(1)
    expect(new URL(page.url()).hash).toBe('#target')
  })

  test('should not emit dsNavigate without an href', async ({ page }) => {
    await page.mount(`
      <ds-button>Save</ds-button>
    `)

    const dsButton = new DsButton(page.locator('ds-button'))
    const clickSpy = await dsButton.el.spyOnEvent('dsClick')
    const navigateSpy = await dsButton.el.spyOnEvent('dsNavigate')

    await dsButton.click()

    await expect(clickSpy).toHaveReceivedEventTimes(1)
    await expect(navigateSpy).toHaveReceivedEventTimes(0)
  })

  test('should emit dsFocus and dsBlur', async ({ page }) => {
    await page.mount(`
      <ds-button>Save</ds-button>
    `)

    const dsButton = new DsButton(page.locator('ds-button'))
    const nativeButton = page.locator('ds-button button')
    const focusSpy = await dsButton.el.spyOnEvent('dsFocus')
    const blurSpy = await dsButton.el.spyOnEvent('dsBlur')

    await nativeButton.focus()
    await nativeButton.blur()

    await expect(focusSpy).toHaveReceivedEventTimes(1)
    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })

  test('should reset the form on click with element-type=reset', async ({ page }) => {
    await page.mount(`
      <form>
        <input name="name" value="default" />
        <ds-button element-type="reset">Reset</ds-button>
      </form>
    `)

    await page.locator('input').fill('changed')
    await new DsButton(page.locator('ds-button')).click()

    await expect(page.locator('input')).toHaveValue('default')
  })

  test('should not fire dsClick when a disabled button is clicked', async ({ page }) => {
    await page.mount(`
      <ds-button disabled>Disabled</ds-button>
    `)
    const dsButton = new DsButton(page.locator('ds-button'))
    const spy = await dsButton.el.spyOnEvent('dsClick')

    await dsButton.el.dispatchEvent('click')
    await page.locator('ds-button button').dispatchEvent('click')

    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('should not submit the form inside a disabled fieldset', async ({ page }) => {
    await page.mount(`
      <form>
        <fieldset disabled>
          <ds-button element-type="submit">Submit</ds-button>
        </fieldset>
      </form>
    `)
    const dsButton = new DsButton(page.locator('ds-button'))
    const spy = await dsButton.el.spyOnEvent('dsClick')
    const submitSpy = await page.locator('form').spyOnEvent('submit')

    await expect(page.locator('ds-button button')).toBeDisabled()
    await expect(dsButton.el).toHaveClass(/is-disabled/)

    await dsButton.el.dispatchEvent('click')
    await page.locator('ds-button button').dispatchEvent('click')

    await expect(spy).toHaveReceivedEventTimes(0)
    await expect(submitSpy).toHaveReceivedEventTimes(0)
  })

  test('should submit again once a disabled fieldset is enabled', async ({ page }) => {
    await page.mount(`
      <form>
        <fieldset disabled>
          <ds-button element-type="submit">Submit</ds-button>
        </fieldset>
      </form>
    `)
    const dsButton = new DsButton(page.locator('ds-button'))
    const nativeButton = page.locator('ds-button button')
    const spy = await dsButton.el.spyOnEvent('dsClick')
    await page
      .locator('form')
      .evaluate((el: HTMLFormElement) => el.addEventListener('submit', ev => ev.preventDefault()))

    await page.locator('fieldset').evaluate((el: HTMLFieldSetElement) => (el.disabled = false))
    await page.waitForChanges()

    await expect(nativeButton).toBeEnabled()
    await nativeButton.click()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('should not submit the form while a submit button is loading', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-button element-type="submit" loading>Submit</ds-button>
      </form>
    `)
    const nativeButton = page.locator('ds-button button')
    const submitSpy = await page.locator('form').spyOnEvent('submit')

    await nativeButton.focus()
    await page.keyboard.press('Enter')
    await nativeButton.dispatchEvent('click')

    await expect(submitSpy).toHaveReceivedEventTimes(0)
  })

  test('should not emit or navigate when a loading link is activated with Enter', async ({ page }) => {
    await page.mount(`
      <ds-button href="#navigated" loading>Open</ds-button>
    `)
    const dsButton = new DsButton(page.locator('ds-button'))
    const clickSpy = await dsButton.el.spyOnEvent('dsClick')
    const navigateSpy = await dsButton.el.spyOnEvent('dsNavigate')
    const url = page.url()

    await page.locator('ds-button a').focus()
    await page.keyboard.press('Enter')

    await expect(clickSpy).toHaveReceivedEventTimes(0)
    await expect(navigateSpy).toHaveReceivedEventTimes(0)
    expect(page.url()).toBe(url)
  })

  test('should keep focus and block activation when a focused button is set to loading', async ({ page }) => {
    await page.mount(`
      <ds-button>Save</ds-button>
    `)
    const dsButton = new DsButton(page.locator('ds-button'))
    const nativeButton = page.locator('ds-button button')
    const spy = await dsButton.el.spyOnEvent('dsClick')

    await nativeButton.focus()
    await dsButton.el.evaluate((el: HTMLDsButtonElement) => (el.loading = true))
    await page.waitForChanges()

    await expect(nativeButton).toBeFocused()
    await expect(nativeButton).not.toHaveAttribute('disabled')
    await expect(nativeButton).toHaveAttribute('aria-disabled', 'true')

    await page.keyboard.press('Enter')
    await dsButton.el.dispatchEvent('click')

    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('should forward a11yCurrent as aria-current to the native button', async ({ page }) => {
    await page.mount(`
      <ds-button a11y-current="page">Home</ds-button>
    `)

    await expect(page.locator('ds-button button')).toHaveAttribute('aria-current', 'page')
  })

  test('should update aria-current when a11yCurrent changes', async ({ page }) => {
    await page.mount(`
      <ds-button a11y-current="page">Home</ds-button>
    `)

    const dsButton = page.locator('ds-button')
    const nativeButton = page.locator('ds-button button')

    await dsButton.evaluate((el: HTMLDsButtonElement) => {
      el.a11yCurrent = ''
    })
    await page.waitForChanges()

    await expect(nativeButton).not.toHaveAttribute('aria-current')

    await dsButton.evaluate((el: HTMLDsButtonElement) => {
      el.a11yCurrent = 'page'
    })
    await page.waitForChanges()

    await expect(nativeButton).toHaveAttribute('aria-current', 'page')
  })

  test('should forward aria-expanded from the host to the native button and follow its changes', async ({ page }) => {
    await page.mount(`
      <ds-button aria-expanded="false">Menu</ds-button>
    `)

    const dsButton = page.locator('ds-button')
    const nativeButton = page.locator('ds-button button')

    await expect(nativeButton).toHaveAttribute('aria-expanded', 'false')

    await dsButton.evaluate(el => el.setAttribute('aria-expanded', 'true'))
    await page.waitForChanges()

    await expect(nativeButton).toHaveAttribute('aria-expanded', 'true')
    await expect(dsButton).not.toHaveAttribute('aria-expanded')
  })

  test('should inherit aria-current from the host', async ({ page }) => {
    await page.mount(`
      <ds-button aria-current="page">Home</ds-button>
    `)

    await expect(page.locator('ds-button button')).toHaveAttribute('aria-current', 'page')
  })

  test('should let a11yCurrent override an inherited aria-current', async ({ page }) => {
    await page.mount(`
      <ds-button aria-current="page">Home</ds-button>
    `)

    const dsButton = page.locator('ds-button')
    const nativeButton = page.locator('ds-button button')

    await expect(dsButton).not.toHaveAttribute('aria-current')

    await dsButton.evaluate((el: HTMLDsButtonElement) => {
      el.a11yCurrent = ''
    })
    await page.waitForChanges()

    await expect(nativeButton).not.toHaveAttribute('aria-current')

    await dsButton.evaluate((el: HTMLDsButtonElement) => {
      el.a11yCurrent = 'step'
    })
    await page.waitForChanges()

    await expect(nativeButton).toHaveAttribute('aria-current', 'step')
  })

  test('should forward a11yCurrent to the native link', async ({ page }) => {
    await page.mount(`
      <ds-button href="/home" a11y-current="page">Home</ds-button>
    `)

    await expect(page.locator('ds-button a')).toHaveAttribute('aria-current', 'page')
  })

  for (const inverted of ['', 'inverted']) {
    test(`should underline a link-colored button (${inverted || 'default'})`, async ({ page }) => {
      await page.mount(`
        <ds-button color="link" ${inverted}>Link</ds-button>
      `)

      const style = await page.locator('ds-button button').evaluate(el => {
        const s = getComputedStyle(el)
        return [s.textDecorationLine, s.textDecorationThickness, s.textUnderlineOffset]
      })

      expect(style).toEqual(['underline', '2px', '4px'])
    })
  }

  for (const attr of ['disabled', 'loading']) {
    test(`should not underline a ${attr} link-colored button`, async ({ page }) => {
      await page.mount(`
        <ds-button color="link" ${attr}>Link</ds-button>
      `)

      await expect(page.locator('ds-button button')).toHaveCSS('text-decoration-line', 'none')
    })
  }

  test('should show a11yTitle as tooltip instead of native title', async ({ page }) => {
    await page.mount(`
      <ds-button icon="edit" square a11y-title="Edit"></ds-button>
    `)

    const nativeButton = page.locator('ds-button button')
    const tooltip = page.locator('ds-button ds-tooltip')

    await expect(nativeButton).not.toHaveAttribute('title')
    await expect(nativeButton).toHaveAttribute('aria-label', 'Edit')
    await expect(tooltip).toHaveText('Edit')
    await expect(tooltip).toHaveAttribute('aria-hidden', 'true')

    await nativeButton.hover()
    await expect(tooltip).toHaveAttribute('aria-hidden', 'false')
  })

  test('should not derive aria-label from a11yTitle when the button has text', async ({ page }) => {
    await page.mount(`
      <ds-button a11y-title="Extra hint">Save</ds-button>
    `)

    const nativeButton = page.locator('ds-button button')

    await expect(nativeButton).not.toHaveAttribute('aria-label')
    await expect(nativeButton).toHaveAccessibleName('Save')
  })

  test('should not derive aria-label from the native title when the button has text', async ({ page }) => {
    await page.mount(`
      <ds-button title="Extra hint">Save</ds-button>
    `)

    const nativeButton = page.locator('ds-button button')

    await expect(nativeButton).not.toHaveAttribute('aria-label')
    await expect(nativeButton).toHaveAttribute('title', 'Extra hint')
    await expect(nativeButton).toHaveAccessibleName('Save')
  })

  test('should let a11yLabel win over the text', async ({ page }) => {
    await page.mount(`
      <ds-button a11y-label="Save document" a11y-title="Extra hint">Save</ds-button>
    `)

    await expect(page.locator('ds-button button')).toHaveAccessibleName('Save document')
  })

  test('should forward tooltipPlacement to the tooltip', async ({ page }) => {
    await page.mount(`
      <ds-button icon="edit" square a11y-title="Edit" tooltip-placement="top"></ds-button>
    `)

    await expect(page.locator('ds-button ds-tooltip')).toHaveJSProperty('placement', 'top')
  })

  test('should warn when square has no accessible name', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[ds-button]')) warnings.push(msg.text())
    })

    await page.mount(`<ds-button icon="edit" square></ds-button>`)
    await expect.poll(() => warnings.length).toBeGreaterThan(0)

    warnings.length = 0
    await page.mount(`<ds-button icon="edit" square a11y-label="Edit"></ds-button>`)
    await page.mount(`<ds-button icon="edit" square a11y-title="Edit"></ds-button>`)
    await page.mount(`<ds-button icon="edit" square title="Edit"></ds-button>`)
    await page.mount(`<ds-button icon="edit" square aria-label="Edit"></ds-button>`)
    await page.waitForChanges()
    expect(warnings).toEqual([])
  })

  test('should not render iconRight when square', async ({ page }) => {
    await page.mount(`<ds-button icon="edit" icon-right="plus" square a11y-label="Edit"></ds-button>`)

    await expect(page.locator('ds-button button [part="icon"]')).toHaveCount(1)
    await expect(page.locator('ds-button [part="icon-right"]')).toHaveCount(0)
  })

  test('should hide both icons and show the spinner while loading', async ({ page }) => {
    await page.mount(`<ds-button icon="edit" icon-right="plus" loading>Save</ds-button>`)

    await expect(page.locator('ds-button [part="icon"]')).toBeHidden()
    await expect(page.locator('ds-button [part="icon-right"]')).toBeHidden()
    await expect(page.locator('ds-button [part="spinner"]')).toBeVisible()

    await page.locator('ds-button').evaluate((el: HTMLDsButtonElement) => (el.loading = false))

    await expect(page.locator('ds-button [part="icon"]')).toBeVisible()
    await expect(page.locator('ds-button [part="icon-right"]')).toBeVisible()
    await expect(page.locator('ds-button [part="spinner"]')).toHaveCount(0)
  })

  test('should not render a tooltip without a11yTitle', async ({ page }) => {
    await page.mount(`
      <ds-button>Click me</ds-button>
    `)

    await expect(page.locator('ds-button ds-tooltip')).toHaveCount(0)
  })

  test('should announce loading in a live region outside the native button', async ({ page }) => {
    await page.mount(`<ds-button>Label</ds-button>`)
    const region = page.locator('ds-button .live-region')
    await expect(region).toBeEmpty()
    await expect(region).toHaveAttribute('aria-live', 'polite')
    await expect(region).toHaveAttribute('aria-atomic', 'true')
    await expect(region).not.toHaveAttribute('role')

    await page.locator('ds-button').evaluate((el: HTMLDsButtonElement) => (el.loading = true))

    await expect(region).toHaveText(/^Label, \S+$/)
    await expect(page.locator('ds-button button .live-region')).toHaveCount(0)
  })

  test('should skip aria-hidden text and collapse whitespace in the loading announcement', async ({ page }) => {
    await page.mount(`<ds-button loading>Save <span aria-hidden="true">★</span>\n  now</ds-button>`)

    await expect(page.locator('ds-button .live-region')).toHaveText(/^Save now, \S+$/)
  })

  test('should announce the text instead of a11yTitle when loading', async ({ page }) => {
    await page.mount(`<ds-button a11y-title="Extra hint" loading>Save</ds-button>`)

    await expect(page.locator('ds-button .live-region')).toHaveText(/^Save, \S+$/)
  })

  test('should not emit dsClick or submit the form when loading', async ({ page }) => {
    await page.mount(`<form><ds-button element-type="submit" loading>Save</ds-button></form>`)
    const dsButton = new DsButton(page.locator('ds-button'))
    const clickSpy = await dsButton.el.spyOnEvent('dsClick')
    const submitSpy = await page.locator('form').spyOnEvent('submit')

    await page.locator('ds-button button').dispatchEvent('click')

    await expect(clickSpy).toHaveReceivedEventTimes(0)
    await expect(submitSpy).toHaveReceivedEventTimes(0)
  })

  test('should not navigate or emit dsNavigate when loading with an href', async ({ page }) => {
    await page.mount(`<ds-button href="#target" loading>Open</ds-button>`)
    const dsButton = new DsButton(page.locator('ds-button'))
    const navigateSpy = await dsButton.el.spyOnEvent('dsNavigate')

    await page.locator('ds-button a').click({ force: true })

    await expect(navigateSpy).toHaveReceivedEventTimes(0)
    expect(new URL(page.url()).hash).toBe('')
  })

  test('wide row group: buttons share the row on tablet and up', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.mount(`<ds-button-group direction="row" wide>
      <ds-button>Left</ds-button>
      <ds-button>Right</ds-button>
    </ds-button-group>`)
    const group = await page.locator('ds-button-group').boundingBox()
    const first = await page.locator('ds-button').first().boundingBox()
    const last = await page.locator('ds-button').last().boundingBox()

    expect(last!.y).toBe(first!.y)
    expect(first!.width).toBeLessThan(group!.width)
    expect(last!.width).toBeLessThan(group!.width)
  })
})

test.describe('label wrapper', () => {
  test('stays a plain inline span without a badge, so no-wrap ellipsis keeps working', async ({ page }) => {
    await page.mount(
      `<div style="width: 120px"><ds-button no-wrap>Kfz-Haftpflichtversicherungsbeitragsrueckerstattung</ds-button></div>`,
    )

    await expect(page.locator('ds-button [part="label"]')).not.toHaveCSS('display', 'flex')
  })

  test('becomes a flex row once a badge is slotted', async ({ page }) => {
    await page.mount(`<ds-button>Inbox<ds-badge size="sm" value="3" label="3 unread"></ds-badge></ds-button>`)

    await expect(page.locator('ds-button [part="label"]')).toHaveCSS('display', 'flex')
  })
})

test.describe('inline badge', () => {
  // seam 15
  test('a badge without color sits inline after the label and is tinted', async ({ page }) => {
    await page.mount(`<ds-button>Inbox<ds-badge size="sm" value="3" label="3 unread"></ds-badge></ds-button>`)
    const badge = new DsBadge(page.locator('ds-badge'))

    await badge.assertInlineIn(page.locator('ds-button'))
    await badge.assertTinted()
  })

  test('color="danger" keeps the solid badge', async ({ page }) => {
    await page.mount(
      `<ds-button>Inbox<ds-badge size="sm" color="danger" value="3" label="3 unread"></ds-badge></ds-button>`,
    )
    const badge = new DsBadge(page.locator('ds-badge'))

    await badge.assertInlineIn(page.locator('ds-button'))
    await badge.assertSolid()
  })
})

test.describe('disabledInteractive', () => {
  test('should stay focusable and announce as disabled but not activate', async ({ page }) => {
    await page.mount(`
      <form id="form"><ds-button id="b" disabled-interactive element-type="submit">Send</ds-button></form>
      <div id="wrap"><ds-button id="l" disabled-interactive href="#went">Link</ds-button></div>
    `)
    await page.evaluate(() => {
      const w = window as any
      w.clicks = 0
      w.dsClicks = 0
      w.submits = 0
      document.getElementById('wrap')!.addEventListener('click', () => w.clicks++)
      document.getElementById('form')!.addEventListener('click', () => w.clicks++)
      document.getElementById('form')!.addEventListener('submit', () => w.submits++)
      document.querySelectorAll('ds-button').forEach(b => b.addEventListener('dsClick', () => w.dsClicks++))
    })
    const native = page.locator('ds-button#b').locator('button')

    await expect(native).not.toHaveAttribute('disabled')
    await expect(native).toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Tab')
    await expect(native).toBeFocused()

    await native.click({ force: true })
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await page.locator('ds-button#l a').click({ force: true })

    expect(await page.evaluate(() => (window as any).dsClicks)).toBe(0)
    expect(await page.evaluate(() => (window as any).submits)).toBe(0)
    expect(page.url()).not.toContain('#went')
    // the native click still bubbles (listen to dsClick for activation)
    expect(await page.evaluate(() => (window as any).clicks)).toBeGreaterThan(0)
  })
})

test.describe('disabled without disabledInteractive', () => {
  for (const [name, markup] of [
    ['plain disabled', `<div id="wrap"><ds-button disabled>X</ds-button></div>`],
    [
      'disabledInteractive in a disabled fieldset',
      `<fieldset disabled id="wrap"><ds-button disabled-interactive>X</ds-button></fieldset>`,
    ],
  ]) {
    test(`should be natively disabled, unfocusable and swallow clicks: ${name}`, async ({ page }) => {
      await page.mount(markup)
      await page.evaluate(() => {
        ;(window as any).clicks = 0
        document.getElementById('wrap')!.addEventListener('click', () => (window as any).clicks++)
      })
      const native = page.locator('ds-button button')

      await expect(native).toHaveAttribute('disabled', '')
      await page.keyboard.press('Tab')
      await expect(native).not.toBeFocused()
      await page.locator('ds-button').click({ force: true })
      expect(await page.evaluate(() => (window as any).clicks)).toBe(0)
    })
  }
})

test.describe('setFocus', () => {
  test('should focus the native control, also when disabledInteractive', async ({ page }) => {
    await page.mount(`<ds-button disabled-interactive>Save</ds-button>`)

    await page.locator('ds-button').evaluate((el: HTMLDsButtonElement) => el.setFocus())
    await expect(page.locator('ds-button button')).toBeFocused()
  })
})

// Overlays and focus traps return focus with the native trigger.focus(), so the host must hand it on.
test.describe('host focus()', () => {
  test('should focus the native button', async ({ page }) => {
    await page.mount(`<ds-button>Open</ds-button>`)
    await page.locator('ds-button').evaluate((el: HTMLElement) => el.focus())
    await expect(page.locator('ds-button button')).toBeFocused()
  })

  test('should focus the native link', async ({ page }) => {
    await page.mount(`<ds-button href="#x">Open</ds-button>`)
    await page.locator('ds-button').evaluate((el: HTMLElement) => el.focus())
    await expect(page.locator('ds-button a')).toBeFocused()
  })

  test('should not take focus when disabled', async ({ page }) => {
    await page.mount(`<ds-button disabled>Open</ds-button>`)
    const focused = await page.locator('ds-button').evaluate((el: HTMLElement) => {
      el.focus()
      return document.activeElement !== document.body
    })
    expect(focused).toBe(false)
  })
})

test.describe('a11yDescription', () => {
  test('should expose the text as the inner button description and clear it', async ({ page }) => {
    await page.mount(`<ds-button>Save</ds-button>`)
    await page.locator('ds-button').evaluate((el: HTMLDsButtonElement) => (el.a11yDescription = 'Foo'))
    const button = new DsButton(page.locator('ds-button'))

    await expect.poll(() => button.accessibleNameAndDescription()).toEqual({ name: 'Save', description: 'Foo' })

    await page.locator('ds-button').evaluate((el: HTMLDsButtonElement) => (el.a11yDescription = ''))
    await expect.poll(async () => (await button.accessibleNameAndDescription()).description).toBe('')
  })
})

test.describe('form data', () => {
  type SubmissionWindow = { submissions: [string, string][][] }

  const recordSubmissions = (page: DsPage) =>
    page.locator('form').evaluate((form: HTMLFormElement) => {
      const win = window as unknown as SubmissionWindow
      win.submissions = []
      form.addEventListener('submit', ev => {
        ev.preventDefault()
        const entries: [string, string][] = []
        new FormData(form).forEach((value, key) => entries.push([key, value as string]))
        win.submissions.push(entries)
      })
    })

  const submissions = (page: DsPage) => page.evaluate(() => (window as unknown as SubmissionWindow).submissions)

  test('should submit name and value of the clicked submit button only', async ({ page }) => {
    await page.mount(`
      <form>
        <ds-button id="save" element-type="submit" name="intent" value="save">Save</ds-button>
        <ds-button id="draft" element-type="submit" name="intent" value="draft">Draft</ds-button>
      </form>
    `)
    await recordSubmissions(page)

    await page.locator('#draft button').click()
    await page.locator('#save button').click()

    expect(await submissions(page)).toEqual([[['intent', 'draft']], [['intent', 'save']]])
  })

  test('should not leak name and value into later form data reads', async ({ page }) => {
    await page.mount(`<form><ds-button element-type="submit" name="intent" value="save">Save</ds-button></form>`)
    await recordSubmissions(page)
    await page.locator('ds-button button').click()

    expect(await getFormEntries(page)).toEqual([])
  })

  test('should submit nothing for a submit button without a name', async ({ page }) => {
    await page.mount(`<form><ds-button element-type="submit" value="save">Save</ds-button></form>`)
    await recordSubmissions(page)

    await page.locator('ds-button button').click()

    expect(await submissions(page)).toEqual([[]])
  })

  test.describe('inverted surface', () => {
    const PROPS = [
      '--_button-color-text',
      '--_button-color-background',
      '--_button-color-border',
      '--_button-color-background-hover',
      '--_button-focus-shadow',
    ]

    for (const color of BUTTON_COLORS) {
      for (const state of ['', 'disabled', 'loading']) {
        test(`should look inverted inside a dark surface: ${color} ${state}`, async ({ page }) => {
          await page.mount(`
            <ds-button id="ref" color="${color}" inverted ${state}>A</ds-button>
            <div style="--ds-surface: inverted"><ds-button id="auto" color="${color}" ${state}>A</ds-button></div>
          `)

          await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), PROPS)
        })
      }

      test(`should look inverted inside a dark surface as .ds-button: ${color}`, async ({ page }) => {
        await page.mount(`
          <button id="ref" class="ds-button is-${color} is-inverted">A</button>
          <div style="--ds-surface: inverted"><button id="auto" class="ds-button is-${color}">A</button></div>
        `)

        await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), PROPS)
      })
    }

    test('should keep its default look outside a dark surface', async ({ page }) => {
      await page.mount(`
        <ds-button id="ref" inverted>A</ds-button>
        <ds-button id="plain">A</ds-button>
      `)

      await expectDifferentComputedStyle(page.locator('#plain'), page.locator('#ref'), PROPS)
    })

    test('should keep slotted ds-text in its default look on a white inverted button', async ({ page }) => {
      await page.mount(`
        <div style="--ds-surface: inverted">
          <ds-button><ds-text id="primary">A</ds-text></ds-button>
          <ds-button inverted><ds-text id="explicit">A</ds-text></ds-button>
          <ds-button color="secondary"><ds-text id="secondary">A</ds-text></ds-button>
        </div>
        <ds-text id="plain">A</ds-text>
        <ds-text id="inverted" inverted>A</ds-text>
      `)

      const TEXT = ['--_text-color']
      await expectSameComputedStyle(page.locator('#primary'), page.locator('#plain'), TEXT)
      await expectSameComputedStyle(page.locator('#explicit'), page.locator('#plain'), TEXT)
      await expectSameComputedStyle(page.locator('#secondary'), page.locator('#inverted'), TEXT)
    })

    test('should turn slotted ds-text inverted on the dark primary fill', async ({ page }) => {
      await page.mount(`
        <ds-button><ds-text id="primary">A</ds-text></ds-button>
        <ds-button color="secondary"><ds-text id="secondary">A</ds-text></ds-button>
        <ds-button disabled><ds-text id="disabled">A</ds-text></ds-button>
        <ds-text id="plain">A</ds-text>
        <ds-text id="inverted" inverted>A</ds-text>
      `)

      const TEXT = ['--_text-color']
      await expectSameComputedStyle(page.locator('#primary'), page.locator('#inverted'), TEXT)
      await expectSameComputedStyle(page.locator('#secondary'), page.locator('#plain'), TEXT)
      await expectSameComputedStyle(page.locator('#disabled'), page.locator('#plain'), TEXT)
    })

    test('should reset the surface for its content only when its fill is white', async ({ page }) => {
      await page.mount(`
        <ds-button id="ref" inverted>A</ds-button>
        <div style="--ds-surface: inverted">
          <ds-button id="primary">A</ds-button>
          <ds-button id="secondary" color="secondary">A</ds-button>
        </div>
      `)

      const flag = (id: string) =>
        page.locator(id).evaluate(n => getComputedStyle(n).getPropertyValue('--ds-surface').trim())
      await expect.poll(() => flag('#ref')).toBe('default')
      await expect.poll(() => flag('#primary')).toBe('default')
      await expect.poll(() => flag('#secondary')).toBe('inverted')
    })
  })
})

test.describe('forced colors', () => {
  test('should draw the icon of an inverted button in the button text color', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(`<ds-button color="secondary" inverted icon="edit">Edit</ds-button>`)
    await page.waitForChanges()

    const { icon, text } = await page.evaluate(() => {
      const root = document.querySelector('ds-button')!.shadowRoot!
      const path = root.querySelector('ds-icon')!.shadowRoot!.querySelector('svg path')!
      return { icon: getComputedStyle(path).fill, text: getComputedStyle(root.querySelector('button')!).color }
    })

    expect(icon).toBe(text)
  })
})
