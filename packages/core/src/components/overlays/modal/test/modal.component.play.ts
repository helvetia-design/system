import {
  DsModal,
  expect,
  mountAnimated,
  resolvedToken,
  test,
  FRAME_SLACK,
  timeEvent,
  type DsPage,
} from '@helvetia-design/playwright'
import { describeAnimatedDismiss, describeTransitionFailure } from '../../test/overlay-transitions'

test.describe('component', () => {
  test('should render ds-modal with sub-components', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal">
        <ds-modal-header>Test Title</ds-modal-header>
        <ds-modal-body><p>Body content</p></ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeVisible()
  })

  test('should open modal on present()', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal">
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeClosed()

    await page.evaluate(() => {
      const modal = document.querySelector('ds-modal') as any
      return modal.present()
    })

    await dsModal.assertToBeOpen()
  })

  test('should close modal on dismiss()', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeOpen()

    await page.evaluate(() => {
      const modal = document.querySelector('ds-modal') as any
      return modal.dismiss()
    })

    await dsModal.assertToBeClosed()
  })

  test('should emit dsWillPresent and dsDidPresent on open', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal">
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    const willPresent = await dsModal.el.spyOnEvent('dsWillPresent')
    const didPresent = await dsModal.el.spyOnEvent('dsDidPresent')

    await page.evaluate(() => {
      const modal = document.querySelector('ds-modal') as any
      return modal.present()
    })

    await expect(willPresent).toHaveReceivedEventTimes(1)
    await expect(didPresent).toHaveReceivedEventTimes(1)
  })

  test('should emit dsWillDismiss and dsDidDismiss on close', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    const willDismiss = await dsModal.el.spyOnEvent('dsWillDismiss')
    const didDismiss = await dsModal.el.spyOnEvent('dsDidDismiss')

    await page.evaluate(() => {
      const modal = document.querySelector('ds-modal') as any
      return modal.dismiss()
    })

    await expect(willDismiss).toHaveReceivedEventTimes(1)
    await expect(didDismiss).toHaveReceivedEventTimes(1)
  })

  test('should close on close button click when closable=true', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeOpen()

    await dsModal.clickClose()

    await dsModal.assertToBeClosed()
  })

  test('should not render close button when closable=false', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open closable="false">
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await expect(dsModal.close.el).not.toBeAttached()
  })

  test('should close on backdrop click when closable=true', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeOpen()

    // Click the top-left corner of the viewport, which lands on the <dialog> backdrop
    // area (outside the centred modal box). ev.target === dialogEl triggers close.
    await page.mouse.click(5, 5)

    await dsModal.assertToBeClosed()
  })

  test('should not close on click inside the dialog padding', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeOpen()
    const padding = await dsModal.dialog.evaluate(el => {
      const style = getComputedStyle(el)
      return { left: parseFloat(style.paddingLeft), top: parseFloat(style.paddingTop) }
    })
    expect(padding.left).toBeGreaterThan(4)

    await dsModal.dialog.click({ position: { x: padding.left / 2, y: padding.top / 2 } })
    await page.waitForChanges()

    await expect(dsModal.el).toHaveAttribute('open')
  })

  test('should not close when a drag starts inside and ends on the backdrop', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeOpen()

    await dsModal.body.hover()
    await page.mouse.down()
    await page.mouse.move(5, 5)
    await page.mouse.up()
    await page.waitForChanges()

    await expect(dsModal.el).toHaveAttribute('open')
  })

  test('should not close on Escape when closable=false', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open closable="false">
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeOpen()

    await page.keyboard.press('Escape')

    await dsModal.assertToBeOpen()
  })

  test('should support direct named slots without sub-components', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <span slot="header">Direct Title</span>
        <div slot="body"><p>Direct body</p></div>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeOpen()
    await dsModal.assertTitleText('Direct Title')
  })

  test('should assign ds-modal-header to header slot', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal">
        <ds-modal-header>My Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const slotValue = await page.evaluate(() => {
      return document.querySelector('ds-modal-header')?.slot
    })
    expect(slotValue).toBe('header')
  })

  test('should assign ds-modal-body to body slot', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal">
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const slotValue = await page.evaluate(() => {
      return document.querySelector('ds-modal-body')?.slot
    })
    expect(slotValue).toBe('body')
  })

  test('should apply is-fullscreen class when fullscreen=true', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" fullscreen>
        <ds-modal-header>Fullscreen</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    await page.evaluate(() => (document.querySelector('ds-modal') as any).present())
    await expect(page.locator('ds-modal')).toHaveClass(/is-fullscreen/)
  })

  test('should not apply is-fullscreen class when fullscreen=false', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal">
        <ds-modal-header>Normal</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    await expect(page.locator('ds-modal')).not.toHaveClass(/is-fullscreen/)
  })

  test('fullscreen modal should not close on Escape when closable=false', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open fullscreen closable="false">
        <ds-modal-header>Fullscreen</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeOpen()

    await page.keyboard.press('Escape')

    await dsModal.assertToBeOpen()
  })

  test('dismiss(data, role) emits that payload on dsWillDismiss and dsDidDismiss', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    const willDismiss = await dsModal.el.spyOnEvent('dsWillDismiss')
    const didDismiss = await dsModal.el.spyOnEvent('dsDidDismiss')

    await page.evaluate(() => {
      const modal = document.querySelector('ds-modal') as any
      return modal.dismiss({ confirmed: true }, 'confirm')
    })

    await expect(willDismiss).toHaveReceivedEventDetail({ data: { confirmed: true }, role: 'confirm' })
    await expect(didDismiss).toHaveReceivedEventDetail({ data: { confirmed: true }, role: 'confirm' })
  })

  test('a later close via the open prop does not replay a previous dismiss payload', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    await dsModal.assertToBeOpen()
    const didDismiss = await dsModal.el.spyOnEvent('dsDidDismiss')

    await page.evaluate(() => (document.querySelector('ds-modal') as any).dismiss({ confirmed: true }, 'confirm'))
    await expect.poll(() => didDismiss.length).toBe(1)

    await page.evaluate(() => ((document.querySelector('ds-modal') as any).open = true))
    await dsModal.assertToBeOpen()
    await page.evaluate(() => ((document.querySelector('ds-modal') as any).open = false))
    await expect.poll(() => didDismiss.length).toBe(2)

    expect(didDismiss.events.map(event => event.detail)).toEqual([
      { data: { confirmed: true }, role: 'confirm' },
      { data: undefined, role: undefined },
    ])
  })

  test('calling dismiss() twice in a row only emits one dsWillDismiss/dsDidDismiss pair', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    const willDismiss = await dsModal.el.spyOnEvent('dsWillDismiss')
    const didDismiss = await dsModal.el.spyOnEvent('dsDidDismiss')

    await page.evaluate(() => {
      const modal = document.querySelector('ds-modal') as any
      modal.dismiss({ confirmed: true }, 'confirm')
      return modal.dismiss({ confirmed: false }, 'cancel')
    })
    await dsModal.assertToBeClosed()

    await expect(willDismiss).toHaveReceivedEventTimes(1)
    await expect(didDismiss).toHaveReceivedEventTimes(1)
    await expect(didDismiss).toHaveReceivedEventDetail({ data: { confirmed: true }, role: 'confirm' })
  })

  test('dismissing via Escape emits role "escape"', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    const didDismiss = await dsModal.el.spyOnEvent('dsDidDismiss')

    await page.keyboard.press('Escape')

    await expect(didDismiss).toHaveReceivedEventDetail({ data: undefined, role: 'escape' })
  })

  test('dismissing via backdrop click emits role "backdrop"', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    const didDismiss = await dsModal.el.spyOnEvent('dsDidDismiss')

    // Click the top-left corner of the viewport, which lands on the <dialog> backdrop
    // area (outside the centred modal box). ev.target === dialogEl triggers close.
    await page.mouse.click(5, 5)

    await expect(didDismiss).toHaveReceivedEventDetail({ data: undefined, role: 'backdrop' })
  })

  test('dismissing via the close button emits role "close"', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dsModal = new DsModal(page.locator('ds-modal'))
    const didDismiss = await dsModal.el.spyOnEvent('dsDidDismiss')

    await dsModal.clickClose()

    await expect(didDismiss).toHaveReceivedEventDetail({ data: undefined, role: 'close' })
  })

  test('ModalController.create() mounts a string component ref into the body slot (no-delegate fallback)', async ({
    page,
  }) => {
    await page.mount(`<div></div>`)

    await page.evaluate(() => {
      customElements.define(
        'test-modal-content',
        class extends HTMLElement {
          connectedCallback() {
            this.textContent = 'Mounted content'
          }
        },
      )
      const controller = (window as any).DesignSystem.modalController
      return controller.create({ component: 'test-modal-content' })
    })

    const modal = new DsModal(page.locator('ds-modal'))
    await modal.assertToBeOpen()
    const content = page.locator('ds-modal test-modal-content')
    await expect(content).toHaveAttribute('slot', 'body')
    await expect(content).toHaveText('Mounted content')
  })

  test('label sets aria-label on the dialog, replacing aria-labelledby', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open label="Component-overlay modal">
        <ds-modal-body>Body only, no header</ds-modal-body>
      </ds-modal>
    `)
    const dialog = page.locator('ds-modal').locator('dialog')
    await expect(dialog).toHaveAttribute('aria-label', 'Component-overlay modal')
    await expect(dialog).toHaveAccessibleName('Component-overlay modal')
  })

  test('label is ignored in favor of the header slot when no label is set', async ({ page }) => {
    await page.mount(`
      <ds-modal id="modal" open>
        <ds-modal-header>Visible title</ds-modal-header>
        <ds-modal-body>Body</ds-modal-body>
      </ds-modal>
    `)
    const dialog = page.locator('ds-modal').locator('dialog')
    await expect(dialog).toHaveAccessibleName('Visible title')
  })

  test('ModalController.create() passes label through to the mounted dialog', async ({ page }) => {
    await page.mount(`<div></div>`)

    await page.evaluate(() => {
      customElements.define(
        'test-modal-label',
        class extends HTMLElement {
          connectedCallback() {
            this.textContent = 'Mounted content'
          }
        },
      )
      const controller = (window as any).DesignSystem.modalController
      return controller.create({ component: 'test-modal-label', label: 'Mounted modal' })
    })

    const dialog = page.locator('ds-modal').locator('dialog')
    await expect(dialog).toHaveAccessibleName('Mounted modal')
  })

  test('ModalController.create() removes the modal from the DOM once dismissed', async ({ page }) => {
    await page.mount(`<div></div>`)

    await page.evaluate(() => {
      customElements.define(
        'test-modal-removal',
        class extends HTMLElement {
          connectedCallback() {
            this.textContent = 'Mounted content'
          }
        },
      )
      return (window as any).DesignSystem.modalController.create({ component: 'test-modal-removal' })
    })

    const modal = new DsModal(page.locator('ds-modal'))
    await modal.assertToBeOpen()
    await page.evaluate(() => (document.querySelector('ds-modal') as any).dismiss())
    await expect(page.locator('ds-modal')).toHaveCount(0)
    await expect(page.locator('test-modal-removal')).toHaveCount(0)
  })

  test.describe('dismiss() without id', () => {
    const modalByName = (page: DsPage, name: string) =>
      new DsModal(page.locator('ds-modal', { has: page.locator(`dialog[aria-label="${name}"]`) }))
    const dismiss = (page: DsPage) => page.evaluate(() => (window as any).DesignSystem.modalController.dismiss())
    const createTwo = async (page: DsPage) => {
      await page.mount(`<div></div>`)
      await page.evaluate(async () => {
        const controller = (window as any).DesignSystem.modalController
        await controller.create({ label: 'First' })
        await controller.create({ label: 'Second' })
      })
      const first = modalByName(page, 'First')
      const second = modalByName(page, 'Second')
      await first.assertToBeOpen()
      await second.assertToBeOpen()
      return { first, second }
    }

    test('closes the topmost modal', async ({ page }) => {
      const { first, second } = await createTwo(page)

      await dismiss(page)

      await second.assertToBeClosed()
      await first.assertToBeOpen()
    })

    test('closes Second, then First, when called twice', async ({ page }) => {
      const { first, second } = await createTwo(page)

      await dismiss(page)
      await second.assertToBeClosed()
      await dismiss(page)

      await first.assertToBeClosed()
    })

    test('closes the remaining modal after the topmost was closed by id', async ({ page }) => {
      await page.mount(`<div></div>`)
      await page.evaluate(async () => {
        const controller = (window as any).DesignSystem.modalController
        await controller.create({ label: 'First' })
        const second = await controller.create({ label: 'Second' })
        second.id = 'second-modal'
      })
      const first = modalByName(page, 'First')
      const second = modalByName(page, 'Second')
      await page.evaluate(() => (window as any).DesignSystem.modalController.dismiss('second-modal'))
      await second.assertToBeClosed()

      await dismiss(page)

      await first.assertToBeClosed()
    })

    test('closes the remaining modal after the topmost was closed with open=false', async ({ page }) => {
      const { first, second } = await createTwo(page)
      await second.el.evaluate((el: HTMLDsModalElement) => (el.open = false))
      await second.assertToBeClosed()

      await dismiss(page)

      await first.assertToBeClosed()
    })

    test('follows document order for declarative open modals', async ({ page }) => {
      await page.mount(
        `<ds-modal open label="First"><ds-modal-body>1</ds-modal-body></ds-modal><ds-modal open label="Second"><ds-modal-body>2</ds-modal-body></ds-modal>`,
      )
      const first = modalByName(page, 'First')
      const second = modalByName(page, 'Second')
      // `open` is a plain attribute, so assertToBeOpen passes before hydration; the stack only knows hydrated modals.
      await expect(first.el).toHaveClass(/is-open/)
      await expect(second.el).toHaveClass(/is-open/)

      await dismiss(page)

      await second.assertToBeClosed()
      await first.assertToBeOpen()
    })

    test('closes the modal below when the topmost is removed from the DOM', async ({ page }) => {
      const { first } = await createTwo(page)
      await page.evaluate(() => document.querySelector('ds-modal:last-of-type')!.remove())

      await dismiss(page)

      await first.assertToBeClosed()
    })

    test('keeps a re-attached open modal in the stack', async ({ page }) => {
      const { first, second } = await createTwo(page)
      await page.evaluate(() => {
        const el = document.querySelector('ds-modal:first-of-type')!
        el.remove()
        document.body.appendChild(el)
      })

      await dismiss(page)

      await first.assertToBeClosed()
      await second.assertToBeOpen()
    })
  })

  test('ModalController.create() ignores bubbled dsDidDismiss events of overlays nested in the content', async ({
    page,
  }) => {
    await page.mount(`<div></div>`)

    await page.evaluate(() => {
      customElements.define(
        'test-modal-nested',
        class extends HTMLElement {
          connectedCallback() {
            this.innerHTML = '<span id="nested-overlay">Mounted content</span>'
          }
        },
      )
      return (window as any).DesignSystem.modalController.create({ component: 'test-modal-nested' })
    })

    const modal = new DsModal(page.locator('ds-modal'))
    await modal.assertToBeOpen()

    // Same shape as the event a nested ds-popup/ds-drawer emits when it closes (bubbles + composed).
    await page.evaluate(() =>
      document
        .querySelector('#nested-overlay')!
        .dispatchEvent(new CustomEvent('dsDidDismiss', { bubbles: true, composed: true })),
    )

    await modal.assertToBeOpen()
    await expect(page.locator('test-modal-nested')).toHaveCount(1)

    await page.evaluate(() => (document.querySelector('ds-modal') as any).dismiss())
    await expect(page.locator('ds-modal')).toHaveCount(0)
  })

  test('should not show the close tooltip on initial focus, but on keyboard focus', async ({ page }) => {
    await page.mount(
      `<button id="opener">Open</button><ds-modal label="Dialog"><ds-modal-header>Title</ds-modal-header><ds-modal-body>Body</ds-modal-body></ds-modal>`,
    )
    const ds = new DsModal(page.locator('ds-modal'))
    const tooltip = page.locator('ds-modal ds-close ds-tooltip')

    await page.locator('#opener').click()
    await page.evaluate(() => (document.querySelector('ds-modal') as any).present())
    await ds.assertToBeOpen()
    await page.waitForChanges()
    await expect(tooltip).toHaveAttribute('aria-hidden', 'true')

    // Programmatic refocus (what showModal() does on open) must not present the tooltip either.
    await page.evaluate(() => {
      const button = document
        .querySelector('ds-modal')!
        .shadowRoot!.querySelector('ds-close')!
        .shadowRoot!.querySelector('button')!
      button.blur()
      button.focus()
    })
    await page.waitForChanges()
    await expect(tooltip).toHaveAttribute('aria-hidden', 'true')

    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(tooltip).toHaveAttribute('aria-hidden', 'false')
  })

  test('should focus the dialog on open, then the close button on first Tab', async ({ page }) => {
    await page.mount(
      `<ds-modal label="Dialog"><ds-modal-header>Title</ds-modal-header><ds-modal-body>Body</ds-modal-body></ds-modal>`,
    )
    const ds = new DsModal(page.locator('ds-modal'))
    await page.evaluate(() => (document.querySelector('ds-modal') as any).present())
    await ds.assertToBeOpen()

    const focused = () =>
      page.evaluate(() => {
        const a = document.querySelector('ds-modal')!.shadowRoot!.activeElement
        return a?.tagName === 'DIALOG' ? 'dialog' : (a?.tagName ?? 'none').toLowerCase()
      })
    expect(await focused()).toBe('dialog')
    const outline = await page.evaluate(
      () => getComputedStyle(document.querySelector('ds-modal')!.shadowRoot!.querySelector('dialog')!).outlineStyle,
    )
    expect(outline).toBe('none')
    await expect(page.locator('ds-modal ds-close ds-tooltip')).toHaveAttribute('aria-hidden', 'true')

    await page.keyboard.press('Tab')
    expect(await focused()).toBe('ds-close')
    await expect(page.locator('ds-modal ds-close ds-tooltip')).toHaveAttribute('aria-hidden', 'false')
  })

  test('should let a consumer autofocus element win over the dialog', async ({ page }) => {
    await page.mount(
      `<ds-modal label="Dialog"><ds-modal-header>Title</ds-modal-header><ds-modal-body><input id="name" autofocus /></ds-modal-body></ds-modal>`,
    )
    const ds = new DsModal(page.locator('ds-modal'))
    await page.evaluate(() => (document.querySelector('ds-modal') as any).present())
    await ds.assertToBeOpen()
    await expect(page.locator('#name')).toBeFocused()
    expect(await page.evaluate(() => document.querySelector('ds-modal')!.shadowRoot!.activeElement)).toBeNull()
  })

  test('should return focus to a ds-button opener on Escape', async ({ page }) => {
    await page.mount(`
      <ds-button onclick="document.querySelector('ds-modal').present()">Open</ds-button>
      <ds-modal label="Dialog"><ds-modal-body><button>Inside</button></ds-modal-body></ds-modal>
    `)
    const ds = new DsModal(page.locator('ds-modal'))
    const opener = page.getByRole('button', { name: 'Open' })
    await opener.focus()
    await page.keyboard.press('Enter')
    await ds.assertToBeOpen()

    await page.keyboard.press('Escape')

    await ds.assertToBeClosed()
    await expect(opener).toBeFocused()
  })
})

test.describe('moved in the DOM', () => {
  test('should not close on Escape when closable=false after being moved', async ({ page }) => {
    await page.mount(
      `<ds-modal label="Dialog" closable="false"><ds-modal-header>Title</ds-modal-header><ds-modal-body>Body</ds-modal-body></ds-modal>`,
    )
    const ds = new DsModal(page.locator('ds-modal'))

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-modal')!)
    })
    await page.waitForChanges()
    await page.evaluate(() => (document.querySelector('ds-modal') as any).present())
    await ds.assertToBeOpen()

    await page.keyboard.press('Escape')

    await ds.assertToBeOpen()
    await expect(ds.el).toHaveAttribute('open')
  })

  test('should close on Escape and sync open after being moved', async ({ page }) => {
    await page.mount(
      `<ds-modal label="Dialog"><ds-modal-header>Title</ds-modal-header><ds-modal-body>Body</ds-modal-body></ds-modal>`,
    )
    const ds = new DsModal(page.locator('ds-modal'))

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-modal')!)
    })
    await page.waitForChanges()
    await page.evaluate(() => (document.querySelector('ds-modal') as any).present())
    await ds.assertToBeOpen()

    await page.keyboard.press('Escape')

    await ds.assertToBeClosed()
  })
})

describeTransitionFailure({
  tag: 'modal',
  markup: `<ds-modal label="Dialog"><ds-modal-header>Title</ds-modal-header><ds-modal-body>Body</ds-modal-body></ds-modal>`,
  cause: 'showModal throws',
  breakOpen: page =>
    page.evaluate(() => {
      const modal = document.querySelector('ds-modal') as any
      modal.shadowRoot.querySelector('dialog').showModal = () => {
        throw new Error('showModal failed')
      }
    }),
})

describeAnimatedDismiss({
  tag: 'modal',
  markup: `<ds-modal label="Dialog" open><ds-modal-header>Title</ds-modal-header><ds-modal-body>Body</ds-modal-body></ds-modal>`,
  PageObject: DsModal,
  nativeDialog: true,
  step: 'moderate',
})

// Did* events wait for the effective motion token, including the reduced-motion switch in the token CSS.
// Wall-clock upper bounds are flaky under parallel load, so: a long override proves the token is read,
// and under reduce the resolved token proves the cap.
test.describe('motion', () => {
  const mountModal = async (page: DsPage, hostStyle = '') => {
    await mountAnimated(page, `<ds-modal style="${hostStyle}"><ds-modal-body>Body</ds-modal-body></ds-modal>`)
    return new DsModal(page.locator('ds-modal'))
  }

  // present, then dismiss — the elapsed ms of each Did* event
  const timeOpenAndDismiss = async (modal: DsModal) => ({
    present: await timeEvent(modal.el, 'dsDidPresent', () => modal.present()),
    dismiss: await timeEvent(modal.el, 'dsDidDismiss', () => modal.dismiss()),
  })

  test('Did* events fire after the moderate token duration', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const modal = await mountModal(page, '--ds-alias-motion-duration-moderate: 600ms')
    const { present, dismiss } = await timeOpenAndDismiss(modal)
    expect(present).toBeGreaterThanOrEqual(600 - FRAME_SLACK)
    expect(dismiss).toBeGreaterThanOrEqual(600 - FRAME_SLACK)
    expect(await modal.dialogOpen()).toBe(false)
  })

  test('under reduced motion Did* events fire after the 100ms cap and the dialog is released', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const modal = await mountModal(page)
    const { present, dismiss } = await timeOpenAndDismiss(modal)
    expect(await resolvedToken(modal.el, '--ds-alias-motion-duration-moderate')).toBe('100ms')
    expect(present).toBeGreaterThanOrEqual(100 - FRAME_SLACK)
    expect(dismiss).toBeGreaterThanOrEqual(100 - FRAME_SLACK)
    expect(await modal.dialogOpen()).toBe(false)
    expect(await modal.dialogIsModal()).toBe(false)
  })
})

test.describe('ModalController', () => {
  const twoModals = `
    <ds-modal id="a" open>
      <ds-modal-header>A</ds-modal-header>
      <ds-modal-body>Body A</ds-modal-body>
    </ds-modal>
    <ds-modal id="b" open>
      <ds-modal-header>B</ds-modal-header>
      <ds-modal-body>Body B</ds-modal-body>
    </ds-modal>
  `

  test('create() rejects and removes the modal when the delegate fails to attach', async ({ page }) => {
    await page.mount(`<div></div>`)

    const message = await page.evaluate(async () => {
      const controller = (window as any).DesignSystem.modalController
      try {
        await controller.create({
          component: 'test-modal-failing',
          delegate: {
            attachViewToDom: () => Promise.reject(new Error('boom')),
            removeViewFromDom: () => Promise.resolve(),
          },
        })
        return 'resolved'
      } catch (error) {
        return (error as Error).message
      }
    })

    expect(message).toBe('boom')
    await expect(page.locator('ds-modal')).toHaveCount(0)
  })

  test('dismiss(id, data, role) closes only that modal and emits the payload', async ({ page }) => {
    await page.mount(twoModals)
    const modalA = new DsModal(page.locator('ds-modal#a'))
    const modalB = new DsModal(page.locator('ds-modal#b'))
    await modalA.assertToBeOpen()
    await modalB.assertToBeOpen()
    const didDismissA = await modalA.el.spyOnEvent('dsDidDismiss')
    const didDismissB = await modalB.el.spyOnEvent('dsDidDismiss')

    await page.evaluate(() => (window as any).DesignSystem.modalController.dismiss('b', { x: 1 }, 'confirm'))

    await modalB.assertToBeClosed()
    await modalA.assertToBeOpen()
    await expect(didDismissB).toHaveReceivedEventDetail({ data: { x: 1 }, role: 'confirm' })
    await expect(didDismissA).toHaveReceivedEventTimes(0)
  })

  test('dismissAll() closes every open modal', async ({ page }) => {
    await page.mount(twoModals)
    const modalA = new DsModal(page.locator('ds-modal#a'))
    const modalB = new DsModal(page.locator('ds-modal#b'))
    await modalA.assertToBeOpen()
    await modalB.assertToBeOpen()

    await page.evaluate(() => (window as any).DesignSystem.modalController.dismissAll())

    await modalA.assertToBeClosed()
    await modalB.assertToBeClosed()
  })

  test('create() passes closable, fullscreen and modalWidth to the modal', async ({ page }) => {
    await page.mount(`<div></div>`)

    await page.evaluate(() =>
      (window as any).DesignSystem.modalController.create({ closable: false, fullscreen: true, modalWidth: 400 }),
    )

    const modal = new DsModal(page.locator('ds-modal'))
    await modal.assertToBeOpen()
    const props = await modal.el.evaluate((el: HTMLDsModalElement) => ({
      closable: el.closable,
      fullscreen: el.fullscreen,
      modalWidth: el.modalWidth,
    }))
    expect(props).toEqual({ closable: false, fullscreen: true, modalWidth: 400 })
  })
})
