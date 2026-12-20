import {
  DsModal,
  DsPopup,
  expect,
  mountAnimated,
  recordMotion,
  resolvedToken,
  test,
  FRAME_SLACK,
  timeEvent,
  type DsPage,
} from '@helvetia-design/playwright'
import { describeAnimatedDismiss, describeTransitionFailure } from '../../test/overlay-transitions'

test.describe('component', () => {
  test('should render ds-popup closed by default', async ({ page }) => {
    await page.mount(`
      <ds-button id="trigger">Open</ds-button>
      <ds-popup id="popup" label="Popup">
        <p>Content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await dsPopup.assertToBeClosed()
  })

  test('should open popup on present()', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup">
        <p>Content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await dsPopup.assertToBeClosed()

    await page.evaluate(() => (document.getElementById('popup') as any).present())

    await dsPopup.assertToBeOpen()
  })

  test('should close popup on dismiss()', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup">
        <p>Content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.evaluate(() => (document.getElementById('popup') as any).present())
    await dsPopup.assertToBeOpen()

    await page.evaluate(() => (document.getElementById('popup') as any).dismiss())

    await dsPopup.assertToBeClosed()
  })

  test('should toggle popup on toggle()', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup">
        <p>Content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))

    await page.evaluate(() => (document.getElementById('popup') as any).toggle())
    await dsPopup.assertToBeOpen()

    await page.evaluate(() => (document.getElementById('popup') as any).toggle())
    await dsPopup.assertToBeClosed()
  })

  test('should emit dsWillPresent and dsDidPresent on open', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup">
        <p>Content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    const willPresent = await dsPopup.el.spyOnEvent('dsWillPresent')
    const didPresent = await dsPopup.el.spyOnEvent('dsDidPresent')

    await page.evaluate(() => (document.getElementById('popup') as any).present())

    await expect(willPresent).toHaveReceivedEventTimes(1)
    await expect.poll(() => didPresent.length).toBe(1)
  })

  test('should emit dsWillDismiss and dsDidDismiss on close', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup">
        <p>Content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.evaluate(() => (document.getElementById('popup') as any).present())

    const willDismiss = await dsPopup.el.spyOnEvent('dsWillDismiss')
    const didDismiss = await dsPopup.el.spyOnEvent('dsDidDismiss')

    await page.evaluate(() => (document.getElementById('popup') as any).dismiss())

    await expect(willDismiss).toHaveReceivedEventTimes(1)
    await expect(didDismiss).toHaveReceivedEventTimes(1)
  })

  test('should render close button when closable=true', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup" closable>
        <p>Content</p>
      </ds-popup>
    `)
    await page.evaluate(() => (document.getElementById('popup') as any).present())
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await expect(dsPopup.close.el).toBeAttached()
  })

  test('should not render close button when closable=false', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup">
        <p>Content</p>
      </ds-popup>
    `)
    await page.evaluate(() => (document.getElementById('popup') as any).present())
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await expect(dsPopup.close.el).not.toBeAttached()
  })

  test('should close on close button click when closable=true', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup" closable>
        <p>Content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.evaluate(() => (document.getElementById('popup') as any).present())
    await dsPopup.assertToBeOpen()

    await dsPopup.close.click()

    await dsPopup.assertToBeClosed()
  })

  test('should close on Escape key when closable=true', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup" closable>
        <p>Content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.evaluate(() => (document.getElementById('popup') as any).present())
    await dsPopup.assertToBeOpen()

    await page.keyboard.press('Escape')

    await dsPopup.assertToBeClosed()
  })

  test('should open via declarative data-popup trigger', async ({ page }) => {
    await page.mount(`
      <ds-button data-popup="popup-declarative">Open</ds-button>
      <ds-popup id="popup-declarative" label="Declarative Popup">
        <p>Content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.getByRole('button', { name: 'Open' }).click()
    await dsPopup.assertToBeOpen()
  })

  test('should set trigger via programmatic API', async ({ page }) => {
    await page.mount(`
      <ds-button id="prog-trigger">Open</ds-button>
      <ds-popup id="popup-prog" label="Programmatic Popup" backdrop-dismiss>
        <p>Content</p>
      </ds-popup>
    `)
    await page.evaluate(() => {
      const popup = document.getElementById('popup-prog') as any
      popup.trigger = document.getElementById('prog-trigger')
    })
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.evaluate(() => (document.getElementById('popup-prog') as any).present())
    await dsPopup.assertToBeOpen()

    // Click outside should dismiss
    await page.mouse.click(128, 128)
    await dsPopup.assertToBeClosed()
  })

  test('should not close on trigger click when backdrop-dismiss and trigger set', async ({ page }) => {
    await page.mount(`
      <ds-button id="trigger-bd">Open</ds-button>
      <ds-popup id="popup-bd" label="Popup" backdrop-dismiss>
        <p>Content</p>
      </ds-popup>
    `)
    await page.evaluate(() => {
      const popup = document.getElementById('popup-bd') as any
      popup.trigger = document.getElementById('trigger-bd')
    })
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.evaluate(() => (document.getElementById('popup-bd') as any).present())
    await dsPopup.assertToBeOpen()

    await page.getByRole('button', { name: 'Open' }).click()

    await dsPopup.assertToBeOpen()
  })

  test('should close on backdrop click when focus is trapped', async ({ page }) => {
    await page.mount(`
      <ds-button data-popup="popup-trap">Open</ds-button>
      <ds-popup id="popup-trap" label="Popup" backdrop backdrop-dismiss>
        <button>Inside</button>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.getByRole('button', { name: 'Open' }).click()
    await dsPopup.assertToBeOpen()

    await page.mouse.click(5, 5)

    await dsPopup.assertToBeClosed()
  })

  test('should close on declarative trigger click when focus is trapped', async ({ page }) => {
    await page.mount(`
      <ds-button data-popup="popup-trap">Open</ds-button>
      <ds-popup id="popup-trap" label="Popup" trap-focus>
        <button>Inside</button>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.getByRole('button', { name: 'Open' }).click()
    await dsPopup.assertToBeOpen()

    await page.getByRole('button', { name: 'Open' }).click()

    await dsPopup.assertToBeClosed()
  })

  test('should move focus into a trapped popup on open', async ({ page }) => {
    await page.mount(`
      <ds-button data-popup="popup-trap">Open</ds-button>
      <ds-popup id="popup-trap" label="Popup" backdrop>
        <p>No focusable content</p>
      </ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.getByRole('button', { name: 'Open' }).click()

    await expect(dsPopup.panel).toBeFocused()
  })

  test('should focus the first slotted focusable element on open', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup">
        <p>Text</p>
        <div><button id="first">First</button></div>
        <button>Second</button>
      </ds-popup>
    `)
    await page.evaluate(() => (document.getElementById('popup') as HTMLDsPopupElement).present())

    await expect(page.locator('#first')).toBeFocused()
  })

  test('should close only the topmost popup on Escape', async ({ page }) => {
    await page.mount(`
      <ds-popup id="first" label="First" closable><p>First</p></ds-popup>
      <ds-popup id="second" label="Second" closable><p>Second</p></ds-popup>
    `)
    const first = new DsPopup(page.locator('#first'))
    const second = new DsPopup(page.locator('#second'))
    await page.evaluate(() => (document.getElementById('first') as HTMLDsPopupElement).present())
    await first.assertToBeOpen()
    await page.evaluate(() => (document.getElementById('second') as HTMLDsPopupElement).present())
    await second.assertToBeOpen()

    await page.keyboard.press('Escape')

    await second.assertToBeClosed()
    await first.assertToBeOpen()
  })

  test('should close a popup inside a modal on Escape without closing the modal', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>
          <ds-popup id="popup" label="Popup" closable><button>Inside</button></ds-popup>
        </ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await dsModal.assertToBeOpen()
    await page.evaluate(() => (document.getElementById('popup') as HTMLDsPopupElement).present())
    await dsPopup.assertToBeOpen()

    await page.keyboard.press('Escape')

    await dsPopup.assertToBeClosed()
    await dsModal.assertToBeOpen()

    await page.keyboard.press('Escape')

    await dsModal.assertToBeClosed()
  })

  test('should set aria-modal only when focus is trapped', async ({ page }) => {
    await page.mount(`
      <ds-popup id="plain" label="Plain"><p>Plain</p></ds-popup>
      <ds-popup id="modal-like" label="Backdrop" backdrop><p>Backdrop</p></ds-popup>
      <ds-popup id="untrapped-backdrop" label="Untrapped" backdrop trap-focus="false"><p>Untrapped</p></ds-popup>
      <ds-popup id="trapped-menu" label="Menu" panel-role="menu" trap-focus><p>Menu</p></ds-popup>
    `)

    await expect(new DsPopup(page.locator('#plain')).panel).not.toHaveAttribute('aria-modal')
    await expect(new DsPopup(page.locator('#modal-like')).panel).toHaveAttribute('aria-modal', 'true')
    await expect(new DsPopup(page.locator('#untrapped-backdrop')).panel).not.toHaveAttribute('aria-modal')
    await expect(new DsPopup(page.locator('#trapped-menu')).panel).not.toHaveAttribute('aria-modal')
  })

  test('should apply panel-role to the panel and not to the host', async ({ page }) => {
    await page.mount(`
      <button id="trigger">Open</button>
      <ds-popup id="popup" label="Menu" panel-role="menu"><p>Menu</p></ds-popup>
    `)
    await page.evaluate(() => {
      const popup = document.getElementById('popup') as HTMLDsPopupElement
      popup.trigger = document.getElementById('trigger') ?? undefined
    })
    const dsPopup = new DsPopup(page.locator('ds-popup'))

    await expect(dsPopup.el).not.toHaveAttribute('role')
    await expect(dsPopup.panel).toHaveAttribute('role', 'menu')
    await expect(page.locator('#trigger')).toHaveAttribute('aria-haspopup', 'menu')
  })

  test('should keep focus on an outside element after click-outside dismiss', async ({ page }) => {
    await page.mount(`
      <button data-popup="popup">Open</button>
      <input id="outside" aria-label="Outside" />
      <ds-popup id="popup" label="Popup" backdrop-dismiss><button>Inside</button></ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    const didDismiss = await dsPopup.el.spyOnEvent('dsDidDismiss')
    await page.getByRole('button', { name: 'Open' }).click()
    await dsPopup.assertToBeOpen()

    await page.locator('#outside').click()

    await dsPopup.assertToBeClosed()
    await expect.poll(() => didDismiss.length).toBe(1)
    await expect(page.locator('#outside')).toBeFocused()
  })

  test('should keep trigger ARIA after the popup is moved in the DOM', async ({ page }) => {
    await page.mount(`
      <button id="trigger">Open</button>
      <div id="target"></div>
      <ds-popup id="popup" label="Popup"><p>Content</p></ds-popup>
    `)
    await page.evaluate(() => {
      const popup = document.getElementById('popup') as HTMLDsPopupElement
      popup.trigger = document.getElementById('trigger') ?? undefined
      return popup.present()
    })
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await dsPopup.assertToBeOpen()

    await page.evaluate(() =>
      document.getElementById('target')?.append(document.getElementById('popup') as HTMLElement),
    )

    const trigger = page.locator('#trigger')
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  })

  test('should set aria-haspopup on declarative triggers before opening', async ({ page }) => {
    await page.mount(`
      <button data-popup="popup-declarative">Open</button>
      <ds-popup id="popup-declarative" label="Declarative Popup"><p>Content</p></ds-popup>
    `)
    const trigger = page.locator('[data-popup="popup-declarative"]')

    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).not.toHaveAttribute('aria-controls')
  })

  test('should reset aria-expanded on the opening trigger when closed via a second trigger', async ({ page }) => {
    await page.mount(`
      <button id="a" data-popup="multi">A</button>
      <button id="b" data-popup="multi">B</button>
      <ds-popup id="multi" label="Popup"><button>Inside</button></ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))

    await page.locator('#a').click()
    await dsPopup.assertToBeOpen()
    await expect(page.locator('#a')).toHaveAttribute('aria-expanded', 'true')

    const dismissTriggers = page.evaluate(() => {
      const popup = document.querySelector('ds-popup')!
      const triggerId = (name: string) =>
        new Promise<string | undefined>(resolve =>
          popup.addEventListener(name, ev => resolve((ev as CustomEvent).detail.trigger?.id), { once: true }),
        )
      return Promise.all([triggerId('dsWillDismiss'), triggerId('dsDidDismiss')])
    })
    await page.locator('#b').dispatchEvent('click')
    await dsPopup.assertToBeClosed()

    expect(await dismissTriggers).toEqual(['a', 'a'])
    await expect(page.locator('#a')).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('#b')).toHaveAttribute('aria-expanded', 'false')
  })

  test('should restore focus to the opening trigger when closed via a second trigger', async ({ page }) => {
    await page.mount(`
      <button id="a" data-popup="multi">A</button>
      <button id="b" data-popup="multi">B</button>
      <ds-popup id="multi" label="Popup"><button id="inside">Inside</button></ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))

    await page.locator('#a').click()
    await dsPopup.assertToBeOpen()
    await page.locator('#inside').focus()

    await page.locator('#b').dispatchEvent('click')
    await dsPopup.assertToBeClosed()

    await expect(page.locator('#a')).toBeFocused()
  })

  test('should close the topmost closable popup on Escape when a non-closable popup is on top', async ({ page }) => {
    await page.mount(`
      <ds-popup id="closable" label="Closable" closable><p>Closable</p></ds-popup>
      <ds-popup id="not-closable" label="Not closable"><p>Not closable</p></ds-popup>
    `)
    const closable = new DsPopup(page.locator('#closable'))
    const notClosable = new DsPopup(page.locator('#not-closable'))
    await page.evaluate(() => (document.getElementById('closable') as HTMLDsPopupElement).present())
    await closable.assertToBeOpen()
    await page.evaluate(() => (document.getElementById('not-closable') as HTMLDsPopupElement).present())
    await notClosable.assertToBeOpen()

    await page.keyboard.press('Escape')

    await closable.assertToBeClosed()
    await notClosable.assertToBeOpen()
  })

  test('should focus the inner control of a slotted ds-button on open', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup">
        <p>Text</p>
        <ds-button id="first">First</ds-button>
        <button>Second</button>
      </ds-popup>
    `)
    await page.evaluate(() => (document.getElementById('popup') as HTMLDsPopupElement).present())

    await expect(page.locator('#first button')).toBeFocused()
  })

  test('should block outside clicks while trapped without backdrop-dismiss', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Popup" trap-focus><button>Inside</button></ds-popup>
      <button id="outside" style="margin-top: 20rem" onclick="window.outsideClicks = (window.outsideClicks ?? 0) + 1">
        Outside
      </button>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.evaluate(() => (document.getElementById('popup') as HTMLDsPopupElement).present())
    await dsPopup.assertToBeOpen()
    await expect(page.getByRole('button', { name: 'Inside' })).toBeFocused()

    await page.locator('#outside').click()

    expect(await page.evaluate(() => (window as Window & { outsideClicks?: number }).outsideClicks ?? 0)).toBe(0)
    await dsPopup.assertToBeOpen()
  })

  test('should remove ARIA from the declarative trigger when the popup is removed', async ({ page }) => {
    await page.mount(`
      <button data-popup="popup">Open</button>
      <ds-popup id="popup" label="Popup"><p>Content</p></ds-popup>
    `)
    const trigger = page.locator('[data-popup="popup"]')
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')

    await page.evaluate(() => document.getElementById('popup')?.remove())

    await expect(trigger).not.toHaveAttribute('aria-haspopup')
    await expect(trigger).not.toHaveAttribute('aria-expanded')
  })

  test('should keep the focus trap after an open popup is moved in the DOM', async ({ page }) => {
    await page.mount(`
      <div id="target"></div>
      <ds-popup id="popup" label="Popup" trap-focus>
        <button id="a">A</button>
        <button id="b">B</button>
      </ds-popup>
      <button id="outside">Outside</button>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.evaluate(() => (document.getElementById('popup') as HTMLDsPopupElement).present())
    await expect(page.locator('#a')).toBeFocused()

    await page.evaluate(() =>
      document.getElementById('target')?.append(document.getElementById('popup') as HTMLElement),
    )
    await dsPopup.assertToBeOpen()
    await page.locator('#b').focus()
    await page.keyboard.press('Tab')

    await expect(page.locator('#a')).toBeFocused()
  })

  test('should return focus to the trigger when a trapped popup closes on Escape', async ({ page }) => {
    await page.mount(`
      <button data-popup="popup">Open</button>
      <ds-popup id="popup" label="Popup" trap-focus closable><button>Inside</button></ds-popup>
    `)
    const dsPopup = new DsPopup(page.locator('ds-popup'))
    await page.getByRole('button', { name: 'Open' }).click()
    await expect(page.getByRole('button', { name: 'Inside' })).toBeFocused()

    await page.keyboard.press('Escape')

    await dsPopup.assertToBeClosed()
    await expect(page.getByRole('button', { name: 'Open' })).toBeFocused()
  })

  // The trigger is usually a ds-button, whose native control sits in its shadow root: focus must
  // still come back to it, so Enter reopens the popup.
  for (const attrs of ['closable', 'closable trap-focus', 'closable backdrop']) {
    test(`should return focus to a ds-button trigger on Escape (${attrs})`, async ({ page }) => {
      await page.mount(`
        <ds-button data-popup="popup">Open</ds-button>
        <ds-popup id="popup" label="Popup" ${attrs}><button>Inside</button></ds-popup>
      `)
      const dsPopup = new DsPopup(page.locator('ds-popup'))
      const trigger = page.getByRole('button', { name: 'Open' })
      await trigger.focus()
      await page.keyboard.press('Enter')
      await dsPopup.assertToBeOpen()
      await expect(page.getByRole('button', { name: 'Inside' })).toBeFocused()

      await page.keyboard.press('Escape')

      await dsPopup.assertToBeClosed()
      await expect(trigger).toBeFocused()
      await page.keyboard.press('Enter')
      await dsPopup.assertToBeOpen()
    })
  }
})

test.describe('accessible name', () => {
  let warnings: string[]

  test.beforeEach(({ page }) => {
    warnings = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[ds-popup]')) warnings.push(msg.text())
    })
  })

  test('should use the slotted heading when label is empty', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup">
        <h2>Popup heading</h2>
        <p>Content</p>
      </ds-popup>
    `)
    await page.evaluate(() => (document.getElementById('popup') as any).present())

    await expect(page.getByRole('dialog', { name: 'Popup heading' })).toBeVisible()
    await page.waitForChanges()
    expect(warnings).toHaveLength(0)
  })

  test('should prefer label over the slotted heading', async ({ page }) => {
    await page.mount(`
      <ds-popup id="popup" label="Explicit label">
        <h2>Popup heading</h2>
      </ds-popup>
    `)
    await page.evaluate(() => (document.getElementById('popup') as any).present())

    await expect(page.getByRole('dialog', { name: 'Explicit label' })).toBeVisible()
    await page.waitForChanges()
    expect(warnings).toHaveLength(0)
  })

  test('should warn once when there is neither label nor heading', async ({ page }) => {
    await page.mount(`<ds-popup id="popup"><p>Content</p></ds-popup>`)

    await page.evaluate(() => (document.getElementById('popup') as any).present())
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.waitForChanges()
    expect(warnings).toHaveLength(1)
  })

  test('should not warn for a non-dialog role', async ({ page }) => {
    await page.mount(`<ds-popup id="popup" panel-role="menu"><p>Content</p></ds-popup>`)

    await page.evaluate(() => (document.getElementById('popup') as any).present())
    await expect(page.getByTestId('ds-popup-panel')).toBeVisible()
    await page.waitForChanges()
    expect(warnings).toHaveLength(0)
  })
})

describeTransitionFailure({
  tag: 'popup',
  markup: `
    <ds-button id="trigger">Open</ds-button>
    <ds-popup id="popup" label="Popup"><p>Content</p></ds-popup>
  `,
  cause: 'positioning throws',
  breakOpen: page =>
    page.evaluate(() => {
      const trigger = document.getElementById('trigger') as HTMLElement
      trigger.getBoundingClientRect = () => {
        throw new Error('positioning failed')
      }
      ;(document.getElementById('popup') as any).trigger = trigger
    }),
  afterFailure: page => expect(page.locator('#trigger button')).toHaveAttribute('aria-expanded', 'false'),
})

const removeWhilePositioning = async (page: DsPage) => {
  await page.mount(`
    <button id="trigger">Open</button>
    <ds-popup id="other" label="Other" closable><p>Other</p></ds-popup>
    <ds-popup id="popup" label="Popup"><p>Content</p></ds-popup>
  `)
  await page.waitForFunction(() => (window as any).dsAppReady)
  await page.evaluate(() => (document.getElementById('other') as HTMLDsPopupElement).present())
  await new DsPopup(page.locator('#other')).assertToBeOpen()
  await page.evaluate(() => {
    const popup = document.getElementById('popup') as HTMLDsPopupElement
    const trigger = document.getElementById('trigger') as HTMLElement
    const original = trigger.getBoundingClientRect.bind(trigger)
    let removed = false
    trigger.getBoundingClientRect = () => {
      if (!removed) {
        removed = true
        ;(window as any).__removedPopup = popup
        popup.remove()
      }
      return original()
    }
    popup.trigger = trigger
    void popup.present()
  })
  await expect(page.locator('#popup')).toHaveCount(0)
  await page.waitForChanges()
}

test.describe('disconnect during open', () => {
  test('should not leave a detached popup in the Escape stack', async ({ page }) => {
    await page.mount(`
      <ds-button id="trigger">Open</ds-button>
      <ds-popup id="first" closable><p>First</p></ds-popup>
      <ds-popup id="second" closable><p>Second</p></ds-popup>
    `)
    await page.waitForFunction(() => (window as any).dsAppReady)
    const second = new DsPopup(page.locator('#second'))
    await page.evaluate(() => (document.getElementById('second') as any).present())
    await second.assertToBeOpen()

    await page.evaluate(() => {
      const first = document.getElementById('first') as any
      first.trigger = document.getElementById('trigger')
      first.open = true
      first.remove()
    })
    await page.waitForChanges()
    await page.keyboard.press('Escape')

    await second.assertToBeClosed()
  })

  test('should not open or touch the trigger when removed while positioning', async ({ page }) => {
    await removeWhilePositioning(page)

    await expect(page.locator('#trigger')).not.toHaveAttribute('aria-expanded')
    await page.keyboard.press('Escape')

    await new DsPopup(page.locator('#other')).assertToBeClosed()
  })

  test('should not emit dsDidPresent when removed during the open animation', async ({ page }) => {
    await mountAnimated(
      page,
      `<ds-popup id="popup" label="Popup" style="--ds-alias-motion-duration-base: 600ms"><p>Content</p></ds-popup>`,
    )

    const presented = await page.locator('#popup').evaluate(async (el: HTMLDsPopupElement) => {
      let count = 0
      el.addEventListener('dsDidPresent', () => count++)
      void el.present()
      await new Promise(resolve => setTimeout(resolve, 300))
      el.remove()
      await new Promise(resolve => setTimeout(resolve, 600))
      return count
    })

    expect(presented).toBe(0)
  })

  test('should open when removed during open and appended again later', async ({ page }) => {
    await removeWhilePositioning(page)
    const popup = new DsPopup(page.locator('#popup'))

    await page.evaluate(() => document.body.append((window as any).__removedPopup as HTMLElement))

    await popup.assertToBeOpen()
    await expect(popup.panel).toBeVisible()
    await expect(page.locator('#trigger')).toHaveAttribute('aria-expanded', 'true')
  })
})

describeAnimatedDismiss({
  tag: 'popup',
  markup: `<ds-popup id="popup" label="Popup" open><p>Content</p></ds-popup>`,
  PageObject: DsPopup,
  nativeDialog: false,
  step: 'base',
})

// Focus waits for the effective base token, including the reduced-motion switch in the token CSS.
// A long override proves the token is read; under reduce the resolved token proves the cap.
test.describe('motion', () => {
  const mountPopup = async (page: DsPage, hostStyle = '') => {
    await mountAnimated(
      page,
      `<button id="trigger" data-popup="popup">Open</button>
      <ds-popup id="popup" label="Popup" backdrop closable style="${hostStyle}"><button id="inner">Inner</button></ds-popup>`,
    )
    await page.locator('#trigger').focus()
    return { popup: new DsPopup(page.locator('ds-popup')), trigger: page.locator('#trigger') }
  }

  const openAndEscape = async (page: DsPage, hostStyle = '') => {
    const { popup, trigger } = await mountPopup(page, hostStyle)
    const present = await timeEvent(popup.el, 'dsDidPresent', () => trigger.click())
    const focusInside = await popup.hasFocusWithin()
    const dismiss = await timeEvent(popup.el, 'dsDidDismiss', () => page.keyboard.press('Escape'))
    return {
      present,
      dismiss,
      focusInside,
      base: await resolvedToken(popup.el, '--ds-alias-motion-duration-base'),
      focusReturned: await trigger.evaluate(el => el === document.activeElement),
    }
  }

  test('focus enters after the base token duration and returns on Escape', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const r = await openAndEscape(page, '--ds-alias-motion-duration-base: 600ms')
    expect(r.present).toBeGreaterThanOrEqual(600 - FRAME_SLACK)
    expect(r.focusInside).toBe(true)
    expect(r.dismiss).toBeGreaterThanOrEqual(600 - FRAME_SLACK)
    expect(r.focusReturned).toBe(true)
  })

  test('under reduced motion focus enters and returns after the 100ms cap', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const r = await openAndEscape(page)
    expect(r.base).toBe('100ms')
    expect(r.present).toBeGreaterThanOrEqual(100 - FRAME_SLACK)
    expect(r.focusInside).toBe(true)
    expect(r.dismiss).toBeGreaterThanOrEqual(100 - FRAME_SLACK)
    expect(r.focusReturned).toBe(true)
  })
})

test.describe('group', () => {
  const present = (page: DsPage, id: string) =>
    page.evaluate(popupId => (document.getElementById(popupId) as HTMLDsPopupElement).present(), id)

  const mountGroup = (page: DsPage, groupFirst = 'g', groupSecond = 'g') =>
    page.mount(`
      <div id="target"></div>
      <ds-popup id="first" label="First" group="${groupFirst}"><p>First</p></ds-popup>
      <ds-popup id="second" label="Second" group="${groupSecond}"><p>Second</p></ds-popup>
    `)

  test('should close the open popup of the same group when another one opens', async ({ page }) => {
    await mountGroup(page)
    const first = new DsPopup(page.locator('#first'))
    const second = new DsPopup(page.locator('#second'))

    await present(page, 'first')
    await first.assertToBeOpen()
    await present(page, 'second')

    await second.assertToBeOpen()
    await first.assertToBeClosed()
  })

  test('should keep popups of different groups open', async ({ page }) => {
    await mountGroup(page, 'a', 'b')
    const first = new DsPopup(page.locator('#first'))
    const second = new DsPopup(page.locator('#second'))

    await present(page, 'first')
    await first.assertToBeOpen()
    await present(page, 'second')

    await second.assertToBeOpen()
    await first.assertToBeOpen()
  })

  test('should no longer dismiss a popup that was removed from the DOM', async ({ page }) => {
    const errors: Error[] = []
    page.on('pageerror', error => errors.push(error))
    await mountGroup(page)
    const second = new DsPopup(page.locator('#second'))
    await present(page, 'first')
    await expect(page.locator('#first')).toHaveClass(/\bis-open\b/)

    await page.evaluate(() => {
      const first = document.getElementById('first')!
      ;(window as any).firstDismissCount = 0
      first.addEventListener('dsWillDismiss', () => (window as any).firstDismissCount++)
      first.remove()
    })
    await present(page, 'second')

    await second.assertToBeOpen()
    expect(await page.evaluate(() => (window as any).firstDismissCount)).toBe(0)
    expect(errors).toEqual([])
  })

  test('should re-register a popup that was moved in the DOM', async ({ page }) => {
    await mountGroup(page)
    const first = new DsPopup(page.locator('#first'))
    const second = new DsPopup(page.locator('#second'))
    await page.evaluate(() => document.getElementById('target')!.append(document.getElementById('first')!))

    await present(page, 'first')
    await first.assertToBeOpen()
    await present(page, 'second')

    await second.assertToBeOpen()
    await first.assertToBeClosed()
  })
})

// floating-ui needs a number, so the default is read from the token and converted to px.
test.describe('offset', () => {
  const openWith = async (page: DsPage, popupAttrs = '') => {
    await page.mount(`
      <div style="padding: 200px">
        <button id="trigger" data-popup="popup">Open</button>
        <ds-popup id="popup" label="Popup" placement="bottom" ${popupAttrs}><p>Content</p></ds-popup>
      </div>
    `)
    const popup = new DsPopup(page.locator('ds-popup'))
    await page.locator('#trigger').click()
    await popup.assertToBeOpen()
    return popup
  }

  const gap = async (page: DsPage, popup: DsPopup) => {
    const trigger = (await page.locator('#trigger').boundingBox())!
    const panel = (await popup.panel.boundingBox())!
    return Math.round(panel.y - (trigger.y + trigger.height))
  }

  test('should space the panel by the --ds-popup-offset token by default', async ({ page }) => {
    const popup = await openWith(page, 'style="--ds-popup-offset: 1.5rem"')
    expect(await gap(page, popup)).toBe(24)
  })

  test('should keep the default distance of 8px', async ({ page }) => {
    const popup = await openWith(page)
    expect(await gap(page, popup)).toBe(8)
  })

  test('should let an explicit offset win over the token, including 0', async ({ page }) => {
    const popup = await openWith(page, 'offset="0" style="--ds-popup-offset: 1.5rem"')
    expect(await gap(page, popup)).toBe(0)
  })
})

// A missing or misplaced arrow stays below the pixel tolerance of the visual tests, so its box is checked here.
test.describe('arrow', () => {
  const center = (box: { x: number; y: number; width: number; height: number }) => ({
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
  })

  const CASES = [
    { placement: 'bottom', across: 'y', along: 'x' },
    { placement: 'top', across: 'y', along: 'x' },
    { placement: 'right', across: 'x', along: 'y' },
    { placement: 'left', across: 'x', along: 'y' },
  ] as const

  for (const { placement, across, along } of CASES) {
    test(`should show the arrow on the panel edge facing the trigger (${placement})`, async ({ page }) => {
      await page.mount(`
        <div style="display: grid; place-items: center; height: 500px">
          <button id="trigger" data-popup="popup">Open</button>
          <ds-popup id="popup" label="Popup" placement="${placement}" arrow style="--popup-min-width: 0"><p>Info</p></ds-popup>
        </div>
      `)
      const popup = new DsPopup(page.locator('ds-popup'))
      await page.locator('#trigger').click()
      await popup.assertToBeOpen()
      await expect(popup.panel).toHaveAttribute('data-placement', placement)

      const arrow = popup.el.locator('[part="arrow"]')
      await expect(arrow).toBeVisible()
      const panelColor = await popup.panel.evaluate(el => getComputedStyle(el).backgroundColor)
      await expect(arrow).toHaveCSS('background-color', panelColor)

      const trigger = center((await page.locator('#trigger').boundingBox())!)
      const tip = center((await arrow.boundingBox())!)
      const panel = (await popup.panel.boundingBox())!
      const edge = { bottom: panel.y, top: panel.y + panel.height, right: panel.x, left: panel.x + panel.width }

      expect(Math.abs(tip[across] - edge[placement])).toBeLessThanOrEqual(1)
      expect(Math.abs(tip[along] - trigger[along])).toBeLessThanOrEqual(1)
    })
  }

  test('should not render an arrow by default', async ({ page }) => {
    await page.mount(`<ds-popup id="popup" label="Popup"><p>Info</p></ds-popup>`)
    await expect(page.locator('ds-popup [part="arrow"]')).toHaveCount(0)
  })
})

// The test fixture turns component animation off; mountAnimated turns it on.
test.describe('backdrop fade', () => {
  const markup = `<button id="trigger" data-popup="popup">Open</button>
    <ds-popup id="popup" label="Popup" backdrop closable><p>Content</p></ds-popup>`

  test('should not fade the backdrop when animation is off', async ({ page }) => {
    await page.mount(markup)
    await expect(page.locator('ds-popup [part="backdrop"]')).toHaveCSS('transition-duration', '0s')
  })

  test('should fade the backdrop in and out when animation is on', async ({ page }) => {
    await mountAnimated(page, markup)
    const popup = new DsPopup(page.locator('ds-popup'))
    const opening = recordMotion(page, 600)
    await page.locator('#trigger').click()
    await popup.assertToBeOpen()
    expect(await opening).toContain('opacity')
    const closing = recordMotion(page, 600)
    await page.keyboard.press('Escape')
    await popup.assertToBeClosed()
    expect(await closing).toContain('opacity')
  })
})
