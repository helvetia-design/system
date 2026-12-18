import { DsDrawer, DsModal, DsTooltip, test, expect } from '@helvetia-design/playwright'

test.describe('component', () => {
  test.beforeEach('Setup', async ({ page }) => {
    await page.mount(`
      <button id="my-trigger">Hover over me</button>
      <ds-tooltip reference="my-trigger">Tooltip content</ds-tooltip>
    `)
  })

  test('should have a default slot', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))

    await dsTooltip.assertToContainText('Tooltip content')
  })

  test('should be hidden by default', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))

    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
  })

  test('should set aria-describedby on trigger after load', async ({ page }) => {
    const trigger = page.locator('#my-trigger')

    await expect(trigger).toHaveAttribute('aria-describedby')
  })

  test('should present and emit dsWillAnimate / dsDidAnimate', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    const willSpy = await dsTooltip.el.spyOnEvent('dsWillAnimate')
    const didSpy = await dsTooltip.el.spyOnEvent('dsDidAnimate')

    await dsTooltip.el.evaluate((el: any) => el.present())

    await expect(willSpy).toHaveReceivedEventTimes(1)
    await expect(didSpy).toHaveReceivedEventTimes(1)
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')
  })

  test('should dismiss and emit dsWillAnimate / dsDidAnimate', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    await dsTooltip.el.evaluate((el: any) => el.present())

    const willSpy = await dsTooltip.el.spyOnEvent('dsWillAnimate')
    const didSpy = await dsTooltip.el.spyOnEvent('dsDidAnimate')

    await dsTooltip.el.evaluate((el: any) => el.dismiss())

    await expect(willSpy).toHaveReceivedEventTimes(1)
    await expect(didSpy).toHaveReceivedEventTimes(1)
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
  })

  test('should show on trigger mouseenter and hide on mouseleave', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    const trigger = page.locator('#my-trigger')

    await trigger.hover()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')

    await page.mouse.move(128, 128)
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
  })

  test('should not present immediately on trigger hover, only after the delay', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    await page.evaluate(() => {
      const w = window as any
      document.querySelector('#my-trigger')!.addEventListener('mouseenter', () => (w.__enterAt = performance.now()))
      document
        .querySelector('ds-tooltip')!
        .addEventListener('dsWillAnimate', () => (w.__presentAt ??= performance.now()))
    })

    await page.locator('#my-trigger').hover()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')

    const elapsed = await page.evaluate(() => (window as any).__presentAt - (window as any).__enterAt)
    expect(elapsed).toBeGreaterThanOrEqual(450)
  })

  test('should never present when the pointer leaves the trigger before the delay', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    const willSpy = await dsTooltip.el.spyOnEvent('dsWillAnimate')

    await page.locator('#my-trigger').hover()
    await page.mouse.move(128, 128)
    // eslint-disable-next-line playwright/no-wait-for-timeout -- proving a pending present was cancelled needs elapsed time
    await page.waitForTimeout(700)

    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
    await expect(willSpy).toHaveReceivedEventTimes(0)
  })

  test('should present instantly on keyboard focus', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))

    await page.locator('#my-trigger').focus()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false', { timeout: 300 })
  })

  test('should hide on Escape while presented by hover', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))

    await page.locator('#my-trigger').hover()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')

    await page.keyboard.press('Escape')
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
  })

  test('should hide on Escape while presented by focus and keep focus on the trigger', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    const trigger = page.locator('#my-trigger')

    await trigger.focus()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')

    await page.keyboard.press('Escape')
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
    await expect(trigger).toBeFocused()
  })

  test('should stay visible while the pointer moves from the trigger onto the tooltip', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))

    await page.locator('#my-trigger').hover()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')

    const box = (await dsTooltip.el.locator('[part="container"]').boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    // eslint-disable-next-line playwright/no-wait-for-timeout -- proving a delayed dismiss does not fire needs elapsed time
    await page.waitForTimeout(300)
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')

    await page.mouse.move(box.x + box.width + 200, box.y + box.height + 200)
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
  })

  test('should stay visible while the trigger has focus and the pointer passes over the tooltip', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    const trigger = page.locator('#my-trigger')

    await trigger.focus()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')

    const box = (await dsTooltip.el.locator('[part="container"]').boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.move(box.x + box.width + 200, box.y + box.height + 200)
    // eslint-disable-next-line playwright/no-wait-for-timeout -- proving a delayed dismiss does not fire needs elapsed time
    await page.waitForTimeout(300)
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')
    await expect(trigger).toBeFocused()
  })

  test('should hide on pointer leave when the trigger only has programmatic focus', async ({ page }) => {
    // e.g. a popup moving initial focus to its close button after a pointer click
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    const trigger = page.locator('#my-trigger')

    await page.mouse.click(5, 5)
    await trigger.evaluate(el => (el as HTMLElement).focus())
    await expect(trigger).toBeFocused()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')

    await trigger.hover()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')
    const box = (await dsTooltip.el.locator('[part="container"]').boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.move(box.x + box.width + 200, box.y + box.height + 200)
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
  })

  test('should not emit a second dismiss when the pointer leaves after Escape', async ({ page }) => {
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))

    await page.locator('#my-trigger').hover()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')
    const box = (await dsTooltip.el.locator('[part="container"]').boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)

    const willSpy = await dsTooltip.el.spyOnEvent('dsWillAnimate')
    await page.keyboard.press('Escape')
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
    await page.mouse.move(box.x + box.width + 200, box.y + box.height + 200)
    // eslint-disable-next-line playwright/no-wait-for-timeout -- proving a delayed dismiss does not fire needs elapsed time
    await page.waitForTimeout(300)

    await expect(willSpy).toHaveReceivedEventTimes(1)
  })

  test('should wrap long content and stay within a narrow viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    await dsTooltip.el.evaluate(el => {
      el.textContent = 'Long tooltip content that must wrap '.repeat(12) + 'a'.repeat(80)
    })
    await page.locator('#my-trigger').hover()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')

    const container = dsTooltip.el.locator('[part="container"]')
    await expect(async () => {
      const box = (await container.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(320)
      expect(box.height).toBeGreaterThan(60)
    }).toPass()
  })

  test('should not react to its former trigger after it was removed', async ({ page }) => {
    const trigger = page.locator('#my-trigger')
    await page.evaluate(() => {
      const w = window as unknown as { __oldTooltip: HTMLElement; __oldEvents: number }
      w.__oldTooltip = document.querySelector('ds-tooltip')!
      w.__oldEvents = 0
      w.__oldTooltip.addEventListener('dsWillAnimate', () => w.__oldEvents++)
      w.__oldTooltip.remove()
      const fresh = document.createElement('ds-tooltip')
      fresh.setAttribute('reference', 'my-trigger')
      fresh.textContent = 'Fresh tooltip'
      document.body.append(fresh)
    })

    await trigger.hover()
    await trigger.focus()
    // eslint-disable-next-line playwright/no-wait-for-timeout -- proving a delayed present never happens needs elapsed time
    await page.waitForTimeout(700)

    const old = await page.evaluate(() => {
      const w = window as unknown as { __oldTooltip: HTMLElement; __oldEvents: number }
      return { hidden: w.__oldTooltip.getAttribute('aria-hidden'), events: w.__oldEvents }
    })
    expect(old).toEqual({ hidden: 'true', events: 0 })
    await expect(page.locator('ds-tooltip')).toHaveAttribute('aria-hidden', 'false')
  })

  test('should stop the previous position tracker before starting a new one on hover then focus', async ({ page }) => {
    const trigger = page.locator('#my-trigger')

    await page.evaluate(() => {
      ;(window as any).__listenerDelta = 0
      const originalAdd = window.addEventListener.bind(window)
      const originalRemove = window.removeEventListener.bind(window)
      window.addEventListener = ((...args: any[]) => {
        ;(window as any).__listenerDelta++
        return (originalAdd as any)(...args)
      }) as any
      window.removeEventListener = ((...args: any[]) => {
        ;(window as any).__listenerDelta--
        return (originalRemove as any)(...args)
      }) as any
    })

    // Simulates hovering the trigger, which starts a position tracker.
    await trigger.hover()
    await expect(page.locator('ds-tooltip')).toHaveAttribute('aria-hidden', 'false')
    const deltaAfterHover = await page.evaluate(() => (window as any).__listenerDelta)
    expect(deltaAfterHover).toBeGreaterThan(0)

    // Simulates focusing the still-hovered trigger, which starts a second tracker.
    await trigger.focus()
    const deltaAfterFocus = await page.evaluate(() => (window as any).__listenerDelta)

    // The tracker started on hover must be stopped before the one from focus starts,
    // so the net number of listeners left on window stays the same.
    expect(deltaAfterFocus).toBe(deltaAfterHover)
  })
})

test.describe('position updates', () => {
  test('should keep following the trigger after a scroll that follows hover then focus', async ({ page }) => {
    await page.mount(`
      <div id="scroller" style="height: 200px; overflow: auto; margin-top: 120px">
        <div style="height: 1000px; padding-top: 20px"><button id="my-trigger">Hover over me</button></div>
      </div>
      <ds-tooltip reference="my-trigger">Tooltip content</ds-tooltip>
    `)
    const trigger = page.locator('#my-trigger')
    const container = page.locator('ds-tooltip [part="container"]')

    await trigger.hover()
    await expect(page.locator('ds-tooltip')).toHaveAttribute('aria-hidden', 'false')
    await trigger.focus()
    await page.locator('#scroller').evaluate(el => el.scrollTo({ top: 30 }))

    await expect(async () => {
      const triggerBox = (await trigger.boundingBox())!
      const containerBox = (await container.boundingBox())!
      expect(containerBox.y - (triggerBox.y + triggerBox.height)).toBeGreaterThanOrEqual(0)
      expect(containerBox.y - (triggerBox.y + triggerBox.height)).toBeLessThanOrEqual(16)
    }).toPass()
  })

  test('should resolve offset and gutter once, not on every scroll tick', async ({ page }) => {
    await page.mount(`
      <div id="scroller" style="height: 200px; overflow: auto; margin-top: 120px">
        <div style="height: 1000px; padding-top: 20px"><button id="my-trigger">Hover over me</button></div>
      </div>
      <ds-tooltip reference="my-trigger">Tooltip content</ds-tooltip>
    `)
    await page.evaluate(() => {
      const w = window as unknown as { __tokenReads: number }
      w.__tokenReads = 0
      const original = CSSStyleDeclaration.prototype.getPropertyValue
      CSSStyleDeclaration.prototype.getPropertyValue = function (property: string) {
        if (property === '--_tooltip-offset' || property === '--_tooltip-gutter') w.__tokenReads++
        return original.call(this, property)
      }
    })

    const container = page.locator('ds-tooltip [part="container"]')
    await page.locator('#my-trigger').focus()
    await expect(page.locator('ds-tooltip')).toHaveAttribute('aria-hidden', 'false')
    await expect(container).toHaveAttribute('data-placement', /.+/)
    const readsAfterPresent = await page.evaluate(() => (window as any).__tokenReads as number)
    expect(readsAfterPresent).toBeGreaterThan(0)
    const yBeforeScroll = (await container.boundingBox())!.y

    for (let i = 1; i <= 5; i++) {
      await page.locator('#scroller').evaluate((el, top) => el.scrollTo({ top }), i * 4)
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    }

    await expect.poll(async () => yBeforeScroll - (await container.boundingBox())!.y).toBeGreaterThan(15)
    const readsAfterScroll = await page.evaluate(() => (window as any).__tokenReads as number)
    expect(readsAfterScroll).toBe(readsAfterPresent)
  })
})

test.describe('offset', () => {
  test('should apply a changed offset while presented', async ({ page }) => {
    await page.mount(`
      <button id="my-trigger">Hover over me</button>
      <ds-tooltip reference="my-trigger" offset="4">Tooltip content</ds-tooltip>
    `)
    const tooltip = page.locator('ds-tooltip')
    const trigger = page.locator('#my-trigger')
    const container = page.locator('ds-tooltip [part="container"]')
    const gap = async () => {
      const triggerBox = (await trigger.boundingBox())!
      return (await container.boundingBox())!.y - (triggerBox.y + triggerBox.height)
    }

    await trigger.focus()
    await expect(tooltip).toHaveAttribute('aria-hidden', 'false')
    await expect.poll(gap).toBeGreaterThan(0)
    // The enter transition still moves the container by about a pixel, so wait until the gap is stable.
    let gapBefore = Number.NaN
    await expect
      .poll(async () => {
        const previous = gapBefore
        gapBefore = await gap()
        return Math.abs(gapBefore - previous)
      })
      .toBeLessThan(0.1)

    await tooltip.evaluate(async (el: HTMLDsTooltipElement) => {
      el.offset = 24
      await el.update()
    })

    await expect.poll(async () => (await gap()) - gapBefore).toBeCloseTo(20, 0)
  })
})

test.describe('inside a dialog', () => {
  for (const dialog of ['ds-modal', 'ds-drawer']) {
    test(`should hide on Escape without closing a surrounding ${dialog}`, async ({ page }) => {
      await page.mount(`
        <${dialog} label="Dialog" open>
          ${dialog === 'ds-modal' ? '<ds-modal-body>' : ''}
          <button id="dialog-trigger">Trigger</button>
          <ds-tooltip reference="dialog-trigger">Dialog tooltip</ds-tooltip>
          ${dialog === 'ds-modal' ? '</ds-modal-body>' : ''}
        </${dialog}>
      `)
      const dialogEl = page.locator(dialog)
      const dsDialog = dialog === 'ds-modal' ? new DsModal(dialogEl) : new DsDrawer(dialogEl)
      const tooltip = new DsTooltip(page.locator('ds-tooltip[reference="dialog-trigger"]'))
      await dsDialog.assertToBeOpen()

      await page.locator('#dialog-trigger').focus()
      await expect(tooltip.el).toHaveAttribute('aria-hidden', 'false')

      await page.keyboard.press('Escape')
      await expect(tooltip.el).toHaveAttribute('aria-hidden', 'true')
      await dsDialog.assertToBeOpen()

      await page.keyboard.press('Escape')
      await dsDialog.assertToBeClosed()
    })
  }
})

test.describe('aria-describedby', () => {
  test('should append its id to an existing aria-describedby and restore it on disconnect', async ({ page }) => {
    await page.mount(`
      <button id="my-trigger" aria-describedby="hint-1">Hover over me</button>
      <span id="hint-1">Hint</span>
      <ds-tooltip reference="my-trigger">Tooltip content</ds-tooltip>
    `)
    const trigger = page.locator('#my-trigger')
    const tooltipId = await page.locator('ds-tooltip').getAttribute('id')

    await expect(trigger).toHaveAttribute('aria-describedby', `hint-1 ${tooltipId}`)

    await page.evaluate(() => document.querySelector('ds-tooltip')?.remove())
    await expect(trigger).toHaveAttribute('aria-describedby', 'hint-1')
  })

  test('should remove aria-describedby on disconnect when it set the only token', async ({ page }) => {
    await page.mount(`
      <button id="my-trigger">Hover over me</button>
      <ds-tooltip reference="my-trigger">Tooltip content</ds-tooltip>
    `)
    const trigger = page.locator('#my-trigger')
    await expect(trigger).toHaveAttribute('aria-describedby')

    await page.evaluate(() => document.querySelector('ds-tooltip')?.remove())
    await expect(trigger).not.toHaveAttribute('aria-describedby')
  })
})

test.describe('moved in the DOM', () => {
  test('should still show on trigger hover after being moved', async ({ page }) => {
    await page.mount(`
      <button id="my-trigger">Hover over me</button>
      <ds-tooltip reference="my-trigger">Tooltip content</ds-tooltip>
    `)
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-tooltip')!)
    })
    await page.waitForChanges()
    await expect(page.locator('#my-trigger')).toHaveAttribute('aria-describedby')
    await page.locator('#my-trigger').hover()
    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')
  })
})

// The reduced-motion switch in the token CSS reaches the component (0.2s → 0.1s).
test.describe('motion', () => {
  const MOTION_CASES = [
    { reducedMotion: 'no-preference', duration: /^0\.2s/ },
    { reducedMotion: 'reduce', duration: /^0\.1s/ },
  ] as const

  MOTION_CASES.forEach(({ reducedMotion, duration }) => {
    test(`fade duration with reducedMotion ${reducedMotion}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.mount(`
        <button id="my-trigger">Hover over me</button>
        <ds-tooltip reference="my-trigger">Tooltip content</ds-tooltip>
      `)
      await expect(page.locator('ds-tooltip [part="container"]')).toHaveCSS('transition-duration', duration)
    })
  })

  test('under reduced motion the tooltip does not fly in', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(`
      <button id="my-trigger">Hover over me</button>
      <ds-tooltip reference="my-trigger" placement="top">Tooltip content</ds-tooltip>
    `)
    await expect(page.locator('ds-tooltip [part="container"]')).toHaveCSS('transform', 'none')
  })
})

test.describe('disabled', () => {
  test('should never present on hover or keyboard focus', async ({ page }) => {
    await page.clock.install()
    await page.mount(`
      <button id="my-trigger">Hover over me</button>
      <ds-tooltip reference="my-trigger" disabled>Tooltip content</ds-tooltip>
    `)
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    const willSpy = await dsTooltip.el.spyOnEvent('dsWillAnimate')

    await page.locator('#my-trigger').hover()
    await page.clock.runFor(1000)
    await page.locator('#my-trigger').focus()
    await page.clock.runFor(1000)

    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'true')
    await expect(willSpy).toHaveReceivedEventTimes(0)
  })
})

test.describe('open', () => {
  test('should present on mount', async ({ page }) => {
    await page.mount(`
      <button id="my-trigger">Hover over me</button>
      <ds-tooltip reference="my-trigger" open>Tooltip content</ds-tooltip>
    `)
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))

    await expect(dsTooltip.el).toHaveAttribute('aria-hidden', 'false')
  })
})

test.describe('content-width', () => {
  const maxWidth = (dsTooltip: DsTooltip) =>
    dsTooltip.el.evaluate((el: HTMLElement) => el.style.getPropertyValue('--tooltip-max-width'))

  test('should set, update and remove --tooltip-max-width on the host', async ({ page }) => {
    await page.mount(`
      <button id="my-trigger">Hover over me</button>
      <ds-tooltip reference="my-trigger" content-width="200">Tooltip content</ds-tooltip>
    `)
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    await expect.poll(() => maxWidth(dsTooltip)).toBe('200px')

    await dsTooltip.el.evaluate((el: HTMLElement) => el.setAttribute('content-width', '320'))
    await expect.poll(() => maxWidth(dsTooltip)).toBe('320px')

    await dsTooltip.el.evaluate((el: HTMLDsTooltipElement) => {
      el.contentWidth = undefined
    })
    await expect.poll(() => maxWidth(dsTooltip)).toBe('')
  })

  test('should remove --tooltip-max-width when the attribute is removed', async ({ page }) => {
    await page.mount(`
      <button id="my-trigger">Hover over me</button>
      <ds-tooltip reference="my-trigger" content-width="200">Tooltip content</ds-tooltip>
    `)
    const dsTooltip = new DsTooltip(page.locator('ds-tooltip'))
    await expect.poll(() => maxWidth(dsTooltip)).toBe('200px')

    await dsTooltip.el.evaluate((el: HTMLElement) => el.removeAttribute('content-width'))

    await expect.poll(() => maxWidth(dsTooltip)).toBe('')
  })
})

test.describe('describeTrigger', () => {
  test('should not add aria-describedby to the trigger when describeTrigger is false', async ({ page }) => {
    await page.mount(`<button id="t">Trigger</button><div id="host"></div>`)
    await page.evaluate(async () => {
      const el = document.createElement('ds-tooltip') as any
      el.reference = 't'
      el.describeTrigger = false
      el.textContent = 'Text'
      document.getElementById('host')!.appendChild(el)
      await el.componentOnReady()
    })

    await expect(page.locator('#t')).not.toHaveAttribute('aria-describedby')
  })

  test('should still add aria-describedby by default', async ({ page }) => {
    await page.mount(`<button id="t">Trigger</button><ds-tooltip reference="t">Text</ds-tooltip>`)

    await expect(page.locator('#t')).toHaveAttribute('aria-describedby', /ds-tooltip-/)
  })
})

test.describe('Escape', () => {
  test('should close the tooltip but not a surrounding modal', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal">
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>
          <button id="t">Trigger</button>
          <ds-tooltip reference="t">Tip</ds-tooltip>
        </ds-modal-body>
      </ds-modal>
    `)
    const modal = new DsModal(page.locator('ds-modal'))
    await modal.present()
    await page.locator('#t').focus()
    await page.locator('ds-tooltip[reference="t"]').evaluate((el: HTMLDsTooltipElement) => el.present())
    await expect(page.locator('ds-tooltip[reference="t"]')).toHaveAttribute('aria-hidden', 'false')

    await page.keyboard.press('Escape')

    await expect(page.locator('ds-tooltip[reference="t"]')).toHaveAttribute('aria-hidden', 'true')
    expect(await modal.dialogOpen()).toBe(true)
  })
})

test.describe('arrow', () => {
  test('should render no arrow element by default', async ({ page }) => {
    await page.mount(`<button id="t">T</button><ds-tooltip reference="t">Tip</ds-tooltip>`)

    await expect(page.locator('ds-tooltip [part="arrow"]')).toHaveCount(0)
  })

  for (const placement of ['top', 'bottom', 'left', 'right'] as const) {
    test(`should sit on the container edge facing the trigger for placement ${placement}`, async ({ page }) => {
      await page.mount(`
        <div style="padding: 200px"><button id="t">Trigger</button></div>
        <ds-tooltip reference="t" arrow placement="${placement}">Tip</ds-tooltip>
      `)
      const tooltip = page.locator('ds-tooltip')
      await tooltip.evaluate((el: HTMLDsTooltipElement) => el.present())
      await expect(tooltip.locator('[part="container"]')).toHaveAttribute('data-placement', placement)

      const { arrow, box } = await tooltip.evaluate(el => {
        const r = (e: Element) => e.getBoundingClientRect()
        const root = el.shadowRoot!
        return {
          arrow: r(root.querySelector('[part="arrow"]')!),
          box: r(root.querySelector('[part="container"]')!),
        }
      })
      const cx = arrow.x + arrow.width / 2
      const cy = arrow.y + arrow.height / 2
      const near = (a: number, b: number) => Math.abs(a - b) <= 2
      // the placement is where the tooltip sits relative to the trigger, so the arrow faces the opposite edge
      if (placement === 'bottom') expect(near(cy, box.top)).toBe(true)
      if (placement === 'top') expect(near(cy, box.bottom)).toBe(true)
      if (placement === 'right') expect(near(cx, box.left)).toBe(true)
      if (placement === 'left') expect(near(cx, box.right)).toBe(true)
    })
  }
})
