import { DsBrandButton, expect, test } from '@helvetia-design/playwright'

const SVG = '<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>'

test.describe('component', () => {
  test('renders with defaults', async ({ page }) => {
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const native = page.locator('ds-brand-button button')

    await brandButton.assertToBeVisible()
    await expect(native).toHaveAttribute('type', 'button')
    await expect(native).toHaveClass(/is-brand-purple/)
    await expect(page.locator('ds-brand-button ds-brand-icon')).toHaveJSProperty('color', 'purple')
    await expect(page.locator('ds-brand-button ds-brand-icon')).toHaveJSProperty('svg', SVG)
    await brandButton.assertToContainText('Label')
  })

  // Overlays and focus traps return focus with the native trigger.focus(), so the host must hand it on.
  test('host focus() focuses the native button', async ({ page }) => {
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)
    await page.locator('ds-brand-button').evaluate((el: HTMLElement) => el.focus())
    await expect(page.locator('ds-brand-button button')).toBeFocused()
  })

  for (const color of ['purple', 'red', 'yellow', 'green']) {
    test(`maps color ${color} to the native button and the brand icon`, async ({ page }) => {
      await page.mount(`<ds-brand-button color="${color}" icon='${SVG}'>Label</ds-brand-button>`)

      await expect(page.locator('ds-brand-button button')).toHaveClass(new RegExp(`is-brand-${color}`))
      await expect(page.locator('ds-brand-button ds-brand-icon')).toHaveJSProperty('color', color)
    })
  }

  test('passes a URL icon as src', async ({ page }) => {
    await page.mount(`<ds-brand-button icon="/assets/images/brand-icons/car-tangerine.svg">Label</ds-brand-button>`)
    const icon = page.locator('ds-brand-button ds-brand-icon')

    await expect(icon).toHaveJSProperty('src', '/assets/images/brand-icons/car-tangerine.svg')
    await expect(icon).toHaveJSProperty('svg', '')
  })

  test('passes inline svg markup as svg', async ({ page }) => {
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)
    const icon = page.locator('ds-brand-button ds-brand-icon')

    await expect(icon).toHaveJSProperty('svg', SVG)
    await expect(icon).toHaveJSProperty('src', '')
  })

  test('warns when icon is missing', async ({ page }) => {
    const messages: string[] = []
    page.on('console', msg => messages.push(msg.text()))

    await page.mount(`<ds-brand-button>Label</ds-brand-button>`)

    expect(messages.join('\n')).toContain('is required')
  })

  test('size lg sets the brand icon size and has-icon-lg without is-lg', async ({ page }) => {
    await page.mount(`<ds-brand-button size="lg" icon='${SVG}'>Label</ds-brand-button>`)
    const native = page.locator('ds-brand-button button')

    await expect(page.locator('ds-brand-button ds-brand-icon')).toHaveJSProperty('size', 'lg')
    await expect(native).toHaveClass(/has-icon-lg/)
    await expect(native).not.toHaveClass(/is-lg/)
  })

  test('disabled disables native, greys the icon and emits no dsClick', async ({ page }) => {
    await page.mount(`<ds-brand-button disabled icon='${SVG}'>Label</ds-brand-button>`)
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const spy = await brandButton.el.spyOnEvent('dsClick')

    await expect(page.locator('ds-brand-button button')).toBeDisabled()
    await expect(page.locator('ds-brand-button ds-brand-icon')).toHaveClass(/is-disabled/)

    await brandButton.el.dispatchEvent('click')
    await page.locator('ds-brand-button button').dispatchEvent('click')

    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('enabled does not grey the icon and emits dsClick', async ({ page }) => {
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const spy = await brandButton.el.spyOnEvent('dsClick')

    await expect(page.locator('ds-brand-button ds-brand-icon')).not.toHaveClass(/is-disabled/)
    await brandButton.el.click()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('loading shows a spinner instead of the icon and blocks activation', async ({ page }) => {
    await page.mount(`<ds-brand-button loading icon='${SVG}'>Label</ds-brand-button>`)
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const native = page.locator('ds-brand-button button')
    const spy = await brandButton.el.spyOnEvent('dsClick')

    await expect(page.locator('ds-brand-button ds-spinner')).toBeVisible()
    await expect(page.locator('ds-brand-button ds-brand-icon')).toBeHidden()
    await brandButton.assertToContainText('Label')
    await expect(native).not.toHaveAttribute('disabled')
    await expect(native).toHaveAttribute('aria-disabled', 'true')
    await expect(native).toHaveAttribute('aria-busy', 'true')

    await native.click({ force: true })

    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('loading keeps focus and announces in a live region outside the native button', async ({ page }) => {
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)
    const native = page.locator('ds-brand-button button')
    const region = page.locator('ds-brand-button [role="status"]')
    await expect(region).toBeEmpty()

    await native.focus()
    await page.locator('ds-brand-button').evaluate((el: HTMLDsBrandButtonElement) => (el.loading = true))

    await expect(native).toBeFocused()
    await expect(region).toHaveText(/^Label, \S+$/)
    await expect(page.locator('ds-brand-button button [role="status"]')).toHaveCount(0)
  })

  test('href renders a link with its attributes and emits dsClick and dsNavigate', async ({ page }) => {
    await page.mount(
      `<ds-brand-button href="#target" target="_self" rel="noopener" download="f.pdf" icon='${SVG}'>Open</ds-brand-button>`,
    )
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const link = page.locator('ds-brand-button a')
    const clickSpy = await brandButton.el.spyOnEvent('dsClick')
    const navigateSpy = await brandButton.el.spyOnEvent('dsNavigate')

    await expect(page.locator('ds-brand-button button')).toHaveCount(0)
    await expect(link).toHaveAttribute('href', '#target')
    await expect(link).toHaveAttribute('target', '_self')
    await expect(link).toHaveAttribute('rel', 'noopener')
    await expect(link).toHaveAttribute('download', 'f.pdf')
    await expect(link).not.toHaveAttribute('type')

    await link.click()

    await expect(clickSpy).toHaveReceivedEventTimes(1)
    await expect(navigateSpy).toHaveReceivedEventTimes(1)
  })

  test('a loading link does not emit or navigate', async ({ page }) => {
    await page.mount(`<ds-brand-button href="#target" loading icon='${SVG}'>Open</ds-brand-button>`)
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const navigateSpy = await brandButton.el.spyOnEvent('dsNavigate')

    await page.locator('ds-brand-button a').click({ force: true })

    await expect(navigateSpy).toHaveReceivedEventTimes(0)
    expect(new URL(page.url()).hash).toBe('')
  })

  test('submit submits the form', async ({ page }) => {
    await page.mount(`<form><ds-brand-button element-type="submit" icon='${SVG}'>Go</ds-brand-button></form>`)
    await page
      .locator('form')
      .evaluate((el: HTMLFormElement) => el.addEventListener('submit', ev => ev.preventDefault()))
    const submitSpy = await page.locator('form').spyOnEvent('submit')

    await page.locator('ds-brand-button button').click()

    await expect(submitSpy).toHaveReceivedEventTimes(1)
  })

  test('reset resets the form', async ({ page }) => {
    await page.mount(
      `<form><input name="a" value="x" /><ds-brand-button element-type="reset" icon='${SVG}'>Reset</ds-brand-button></form>`,
    )
    await page.locator('input').fill('changed')

    await page.locator('ds-brand-button button').click()

    await expect(page.locator('input')).toHaveValue('x')
  })

  test('is inert inside a disabled fieldset', async ({ page }) => {
    await page.mount(
      `<form><fieldset disabled><ds-brand-button element-type="submit" icon='${SVG}'>Go</ds-brand-button></fieldset></form>`,
    )
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const clickSpy = await brandButton.el.spyOnEvent('dsClick')
    const submitSpy = await page.locator('form').spyOnEvent('submit')

    await expect(page.locator('ds-brand-button button')).toBeDisabled()
    await brandButton.el.dispatchEvent('click')
    await page.locator('ds-brand-button button').dispatchEvent('click')

    await expect(clickSpy).toHaveReceivedEventTimes(0)
    await expect(submitSpy).toHaveReceivedEventTimes(0)
  })

  test('a loading submit does not submit', async ({ page }) => {
    await page.mount(`<form><ds-brand-button element-type="submit" loading icon='${SVG}'>Go</ds-brand-button></form>`)
    const submitSpy = await page.locator('form').spyOnEvent('submit')

    await page.locator('ds-brand-button button').focus()
    await page.keyboard.press('Enter')

    await expect(submitSpy).toHaveReceivedEventTimes(0)
  })

  test('emits dsFocus and dsBlur', async ({ page }) => {
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const focusSpy = await brandButton.el.spyOnEvent('dsFocus')
    const blurSpy = await brandButton.el.spyOnEvent('dsBlur')

    await page.locator('ds-brand-button button').focus()
    await page.locator('ds-brand-button button').blur()

    await expect(focusSpy).toHaveReceivedEventTimes(1)
    await expect(blurSpy).toHaveReceivedEventTimes(1)
  })

  test('forwards the aria props to the native button', async ({ page }) => {
    await page.mount(
      `<ds-brand-button a-1-1y-label="Custom" a-1-1y-controls="panel" a-1-1y-current="page" a-1-1y-haspopup="menu" icon='${SVG}'>Label</ds-brand-button>`,
    )
    const native = page.locator('ds-brand-button button')

    await expect(native).toHaveAttribute('aria-label', 'Custom')
    await expect(native).toHaveAttribute('aria-controls', 'panel')
    await expect(native).toHaveAttribute('aria-current', 'page')
    await expect(native).toHaveAttribute('aria-haspopup', 'menu')
    await expect(native).toHaveAccessibleName('Custom')
  })

  test('inherits aria-label, aria-controls and aria-haspopup from the host', async ({ page }) => {
    await page.mount(
      `<ds-brand-button aria-label="Inherited" aria-controls="panel" aria-haspopup="true" icon='${SVG}'>Label</ds-brand-button>`,
    )
    const native = page.locator('ds-brand-button button')

    await expect(native).toHaveAttribute('aria-label', 'Inherited')
    await expect(native).toHaveAttribute('aria-controls', 'panel')
    await expect(native).toHaveAttribute('aria-haspopup', 'true')
  })

  test('names the button from the label text and excludes the icon', async ({ page }) => {
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)

    await expect(page.locator('ds-brand-button button')).toHaveAccessibleName('Label')
  })

  test('warns when there is neither label text nor a11yLabel', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[ds-brand-button]')) warnings.push(msg.text())
    })

    await page.mount(`<ds-brand-button icon='${SVG}'></ds-brand-button>`)
    await expect.poll(() => warnings.length).toBeGreaterThan(0)

    warnings.length = 0
    await page.mount(`<ds-brand-button a-1-1y-label="Named" icon='${SVG}'></ds-brand-button>`)
    await page.waitForChanges()
    expect(warnings).toEqual([])
  })

  test('forwards the host title to the native button when it has text', async ({ page }) => {
    await page.mount(`<ds-brand-button title="Hint" icon='${SVG}'>Label</ds-brand-button>`)
    const native = page.locator('ds-brand-button button')

    await expect(native).toHaveAttribute('title', 'Hint')
    await expect(native).toHaveAccessibleName('Label')
  })

  test('names an icon-only button from the host title', async ({ page }) => {
    await page.mount(`<ds-brand-button title="Hint" icon='${SVG}'></ds-brand-button>`)

    await expect(page.locator('ds-brand-button button')).toHaveAccessibleName('Hint')
  })

  test('a long unbroken label stays inside the tile', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.mount(
      `<div style="width:200px"><ds-brand-button icon='${SVG}'>Versicherungsbedingungenverzeichnisliste</ds-brand-button></div>`,
    )
    const host = await page.locator('ds-brand-button').boundingBox()
    const label = await page.locator('ds-brand-button [part="label"]').boundingBox()

    expect(host!.width).toBeLessThanOrEqual(200)
    expect(label!.x + label!.width).toBeLessThanOrEqual(host!.x + host!.width + 0.5)
  })

  test('an empty label takes no space and reappears with text', async ({ page }) => {
    await page.mount(`<ds-brand-button a-1-1y-label="Named" icon='${SVG}'></ds-brand-button>`)
    const label = page.locator('ds-brand-button [part="label"]')

    await expect(label).toHaveCSS('display', 'none')

    await page.locator('ds-brand-button').evaluate(el => (el.textContent = 'Later'))
    await expect(label).not.toHaveCSS('display', 'none')
  })

  test('mirrors a host aria-expanded set after load to the native button', async ({ page }) => {
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)
    const native = page.locator('ds-brand-button button')

    await page.locator('ds-brand-button').evaluate(el => el.setAttribute('aria-expanded', 'true'))
    await expect(native).toHaveAttribute('aria-expanded', 'true')

    await page.locator('ds-brand-button').evaluate(el => el.setAttribute('aria-expanded', 'false'))
    await expect(native).toHaveAttribute('aria-expanded', 'false')
  })

  test('warns when the label is removed later and nothing else names the button', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[ds-brand-button]')) warnings.push(msg.text())
    })
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)
    expect(warnings).toEqual([])

    await page.locator('ds-brand-button').evaluate(el => (el.textContent = ''))
    await expect.poll(() => warnings.length).toBeGreaterThan(0)
  })

  test('tap emits dsClick', { tag: '@touch' }, async ({ page }) => {
    await page.mount(`<ds-brand-button icon='${SVG}'>Label</ds-brand-button>`)
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const spy = await brandButton.el.spyOnEvent('dsClick')

    await brandButton.tap()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('tap on a loading button emits nothing', { tag: '@touch' }, async ({ page }) => {
    await page.mount(`<ds-brand-button loading icon='${SVG}'>Label</ds-brand-button>`)
    const brandButton = new DsBrandButton(page.locator('ds-brand-button'))
    const spy = await brandButton.el.spyOnEvent('dsClick')

    await brandButton.el.tap({ force: true })

    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('ds-button no longer renders a brand icon and keeps size lg', async ({ page }) => {
    await page.mount(`<ds-button brand-icon="/assets/images/brand-icons/car-tangerine.svg" size="lg">Label</ds-button>`)

    await expect(page.locator('ds-button ds-brand-icon')).toHaveCount(0)
    await expect(page.locator('ds-button')).toHaveClass(/is-lg/)
    await expect(page.locator('ds-button')).not.toHaveClass(/has-brand-icon/)
  })

  test('wide row group: brand buttons share the row on tablet and up', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.mount(`<ds-button-group direction="row" wide>
      <ds-brand-button icon='${SVG}'>Left</ds-brand-button>
      <ds-brand-button icon='${SVG}'>Right</ds-brand-button>
    </ds-button-group>`)
    const group = await page.locator('ds-button-group').boundingBox()
    const first = await page.locator('ds-brand-button').first().boundingBox()
    const last = await page.locator('ds-brand-button').last().boundingBox()

    expect(last!.y).toBe(first!.y)
    expect(first!.width).toBeLessThan(group!.width)
    expect(last!.width).toBeLessThan(group!.width)
  })
})
