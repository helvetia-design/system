import {
  DsDrawer,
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
  test('should render ds-drawer closed by default', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await dsDrawer.assertToBeClosed()
  })

  test('should open drawer on present()', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await dsDrawer.assertToBeClosed()

    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())

    await dsDrawer.assertToBeOpen()
  })

  test('should close drawer on dismiss()', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await dsDrawer.assertToBeOpen()

    await page.evaluate(() => (document.querySelector('ds-drawer') as any).dismiss())

    await dsDrawer.assertToBeClosed()
  })

  test('should emit dsWillPresent and dsDidPresent on open', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    const willPresent = await dsDrawer.el.spyOnEvent('dsWillPresent')
    const didPresent = await dsDrawer.el.spyOnEvent('dsDidPresent')

    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())

    await expect(willPresent).toHaveReceivedEventTimes(1)
    await expect(didPresent).toHaveReceivedEventTimes(1)
  })

  test('should emit dsWillDismiss and dsDidDismiss on close', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())

    const willDismiss = await dsDrawer.el.spyOnEvent('dsWillDismiss')
    const didDismiss = await dsDrawer.el.spyOnEvent('dsDidDismiss')

    await page.evaluate(() => (document.querySelector('ds-drawer') as any).dismiss())

    await expect(willDismiss).toHaveReceivedEventTimes(1)
    await expect(didDismiss).toHaveReceivedEventTimes(1)
  })

  test('should close when press and release both happen on the backdrop', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer" open>
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await dsDrawer.assertToBeOpen()

    await page.mouse.click(5, 5)

    await dsDrawer.assertToBeClosed()
  })

  test('should not close when a drag starts inside the panel and ends on the backdrop', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer" open>
        <p id="content">Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await dsDrawer.assertToBeOpen()

    await page.locator('#content').hover()
    await page.mouse.down()
    await page.mouse.move(5, 5)
    await page.mouse.up()
    await page.waitForChanges()

    await dsDrawer.assertToBeOpen()
  })

  test('should render close button when closable=true', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await expect(dsDrawer.close.el).toBeAttached()
  })

  test('should not render close button when closable=false', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer" closable="false">
        <p>Content</p>
      </ds-drawer>
    `)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await expect(dsDrawer.close.el).not.toBeAttached()
  })

  test('should close on close button click', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await dsDrawer.assertToBeOpen()

    await dsDrawer.close.click()

    await dsDrawer.assertToBeClosed()
  })

  test('should close on Escape key', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await dsDrawer.assertToBeOpen()

    await page.keyboard.press('Escape')

    await dsDrawer.assertToBeClosed()
  })

  test('should not close on Escape when closable=false', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer" closable="false">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await dsDrawer.assertToBeOpen()

    await page.keyboard.press('Escape')

    await dsDrawer.assertToBeOpen()
  })

  test('should apply container class when container prop is set', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer" container="full">
        <p>Content</p>
      </ds-drawer>
    `)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())

    const container = page.locator('ds-drawer').locator('.ds-container')
    await expect(container).toHaveClass(/is-full/)
  })
})

test.describe('moved in the DOM', () => {
  test('should not close on Escape when closable=false after being moved', async ({ page }) => {
    await page.mount(`<ds-drawer label="Dialog" closable="false"><p>Content</p></ds-drawer>`)
    const ds = new DsDrawer(page.locator('ds-drawer'))

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-drawer')!)
    })
    await page.waitForChanges()
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await ds.assertToBeOpen()

    await page.keyboard.press('Escape')

    await ds.assertToBeOpen()
    await expect(ds.el).toHaveAttribute('open')
  })

  test('should close on Escape and sync open after being moved', async ({ page }) => {
    await page.mount(`<ds-drawer label="Dialog"><p>Content</p></ds-drawer>`)
    const ds = new DsDrawer(page.locator('ds-drawer'))

    await page.evaluate(() => {
      const newParent = document.createElement('div')
      document.body.appendChild(newParent)
      newParent.appendChild(document.querySelector('ds-drawer')!)
    })
    await page.waitForChanges()
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await ds.assertToBeOpen()

    await page.keyboard.press('Escape')

    await ds.assertToBeClosed()
    await expect(ds.el).not.toHaveAttribute('open')
  })
})

test.describe('accessible name', () => {
  let warnings: string[]

  test.beforeEach(({ page }) => {
    warnings = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('[ds-drawer]')) warnings.push(msg.text())
    })
  })

  test('should use the slotted heading when label is empty', async ({ page }) => {
    await page.mount(`
      <ds-drawer>
        <h2>Drawer heading</h2>
        <p>Content</p>
      </ds-drawer>
    `)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())

    await expect(page.getByRole('dialog', { name: 'Drawer heading' })).toBeVisible()
    await page.waitForChanges()
    expect(warnings).toHaveLength(0)
  })

  test('should prefer label over the slotted heading', async ({ page }) => {
    await page.mount(`
      <ds-drawer label="Explicit label">
        <h2>Drawer heading</h2>
      </ds-drawer>
    `)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())

    await expect(page.getByRole('dialog', { name: 'Explicit label' })).toBeVisible()
    await page.waitForChanges()
    expect(warnings).toHaveLength(0)
  })

  test('should focus the dialog on open, then the close button on first Tab', async ({ page }) => {
    await page.mount(`<ds-drawer label="Drawer"><p>Body</p></ds-drawer>`)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await expect(page.locator('ds-drawer')).toHaveAttribute('open', '')

    const focused = () =>
      page.evaluate(() => {
        const a = document.querySelector('ds-drawer')!.shadowRoot!.activeElement
        return a?.tagName === 'DIALOG' ? 'dialog' : (a?.tagName ?? 'none').toLowerCase()
      })
    expect(await focused()).toBe('dialog')
    const outline = await page.evaluate(
      () => getComputedStyle(document.querySelector('ds-drawer')!.shadowRoot!.querySelector('dialog')!).outlineStyle,
    )
    expect(outline).toBe('none')
    await expect(page.locator('ds-drawer ds-close ds-tooltip')).toHaveAttribute('aria-hidden', 'true')

    await page.keyboard.press('Tab')
    expect(await focused()).toBe('ds-close')
    await expect(page.locator('ds-drawer ds-close ds-tooltip')).toHaveAttribute('aria-hidden', 'false')
  })

  test('should let a consumer autofocus element win over the dialog', async ({ page }) => {
    await page.mount(`<ds-drawer label="Drawer"><input id="name" autofocus /></ds-drawer>`)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await expect(page.locator('#name')).toBeFocused()
    expect(await page.evaluate(() => document.querySelector('ds-drawer')!.shadowRoot!.activeElement)).toBeNull()
  })

  test('should return focus to a ds-button opener on Escape', async ({ page }) => {
    await page.mount(`
      <ds-button onclick="document.querySelector('ds-drawer').present()">Open</ds-button>
      <ds-drawer label="Drawer"><button>Inside</button></ds-drawer>
    `)
    const ds = new DsDrawer(page.locator('ds-drawer'))
    const opener = page.getByRole('button', { name: 'Open' })
    await opener.focus()
    await page.keyboard.press('Enter')
    await ds.assertToBeOpen()

    await page.keyboard.press('Escape')

    await ds.assertToBeClosed()
    await expect(opener).toBeFocused()
  })

  test('should name the dialog before it receives focus', async ({ page }) => {
    await page.mount(`
      <ds-drawer>
        <h2>Drawer heading</h2>
        <button>Inside</button>
      </ds-drawer>
    `)
    const labelOnPresent = await page.evaluate(() => {
      const drawer = document.querySelector('ds-drawer') as any
      return new Promise<string | null>(resolve => {
        drawer.addEventListener(
          'focusin',
          () => resolve(drawer.shadowRoot.querySelector('dialog').getAttribute('aria-label')),
          { once: true },
        )
        drawer.present()
      })
    })

    expect(labelOnPresent).toBe('Drawer heading')
  })

  test('should warn once when there is neither label nor heading', async ({ page }) => {
    await page.mount(`<ds-drawer><p>Content</p></ds-drawer>`)

    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.waitForChanges()
    expect(warnings).toHaveLength(1)
  })
})

test.describe('deprecated container value', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should warn once and render the narrow gutter for container="compact"', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('ds-drawer')) warnings.push(msg.text())
    })
    await page.mount(`<ds-drawer label="Drawer" container="compact"><p>Content</p></ds-drawer>`)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    const container = page.locator('ds-drawer .ds-container')
    await expect(container).toHaveClass(/is-narrow/)
    await expect(container).toHaveCSS('padding-left', '48px')
    expect(warnings).toHaveLength(1)
  })
})

test.describe('deprecated --drawer-width-default', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should still be the whole max-width, gutter included', async ({ page }) => {
    await page.mount(`<ds-drawer label="Drawer" style="--drawer-width-default: 700px"><p>Content</p></ds-drawer>`)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await expect(page.locator('ds-drawer .ds-container')).toHaveCSS('max-width', '700px')
  })
})

test.describe('container values', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  const present = (page: any) => page.evaluate(() => (document.querySelector('ds-drawer') as any).present())

  for (const [value, cls] of [
    ['default', 'is-page'],
    ['fluid', 'is-full'],
  ] as const) {
    test(`should map deprecated container="${value}" to ${cls} and warn once`, async ({ page }) => {
      const warnings: string[] = []
      page.on('console', msg => {
        if (msg.type() === 'warning' && msg.text().includes('ds-drawer')) warnings.push(msg.text())
      })
      await page.mount(`<ds-drawer label="Drawer" container="${value}"><p>Content</p></ds-drawer>`)
      await present(page)
      await expect(page.locator('ds-drawer .ds-container')).toHaveClass(new RegExp(cls))
      expect(warnings).toHaveLength(1)
    })
  }

  test('should warn and re-map when container changes at runtime', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'warning' && msg.text().includes('ds-drawer')) warnings.push(msg.text())
    })
    await page.mount(`<ds-drawer label="Drawer" container="page"><p>Content</p></ds-drawer>`)
    await present(page)
    await page.locator('ds-drawer').evaluate(el => ((el as any).container = 'fluid'))
    await expect(page.locator('ds-drawer .ds-container')).toHaveClass(/is-full/)
    expect(warnings).toHaveLength(1)
  })
})

test.describe('--drawer-p', () => {
  test.use({ viewport: { width: 1440, height: 800 } })

  test('should apply as the whole padding when set', async ({ page }) => {
    await page.mount(`<ds-drawer label="Drawer" style="--drawer-p: 10px 20px"><p>Content</p></ds-drawer>`)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    const c = page.locator('ds-drawer .ds-container')
    await expect(c).toHaveCSS('padding-top', '10px')
    await expect(c).toHaveCSS('padding-left', '20px')
  })

  test('should use the container gutter when unset', async ({ page }) => {
    await page.mount(`<ds-drawer label="Drawer"><p>Content</p></ds-drawer>`)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())
    await expect(page.locator('ds-drawer .ds-container')).toHaveCSS('padding-left', '64px')
  })
})

describeTransitionFailure({
  tag: 'drawer',
  markup: `<ds-drawer label="Drawer"><p>Content</p></ds-drawer>`,
  cause: 'showModal throws',
  breakOpen: page =>
    page.evaluate(() => {
      const drawer = document.querySelector('ds-drawer') as any
      drawer.shadowRoot.querySelector('dialog').showModal = () => {
        throw new Error('showModal failed')
      }
    }),
})

describeAnimatedDismiss({
  tag: 'drawer',
  markup: `<ds-drawer label="Drawer" open><p>Content</p></ds-drawer>`,
  PageObject: DsDrawer,
  nativeDialog: true,
  step: 'moderate',
})

// Did* events wait for the effective motion token, including the reduced-motion switch in the token CSS.
// Wall-clock upper bounds are flaky under parallel load, so: a long override proves the token is read,
// and under reduce the resolved token proves the cap.
test.describe('motion', () => {
  const mountDrawer = async (page: DsPage, hostStyle = '') => {
    await mountAnimated(page, `<ds-drawer style="${hostStyle}" label="Drawer"><p>Body</p></ds-drawer>`)
    return new DsDrawer(page.locator('ds-drawer'))
  }

  // present, then dismiss — the elapsed ms of each Did* event
  const timeOpenAndDismiss = async (drawer: DsDrawer) => ({
    present: await timeEvent(drawer.el, 'dsDidPresent', () => drawer.present()),
    dismiss: await timeEvent(drawer.el, 'dsDidDismiss', () => drawer.dismiss()),
  })

  test('Did* events fire after the moderate token duration', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const drawer = await mountDrawer(page, '--ds-alias-motion-duration-moderate: 600ms')
    const { present, dismiss } = await timeOpenAndDismiss(drawer)
    expect(present).toBeGreaterThanOrEqual(600 - FRAME_SLACK)
    expect(dismiss).toBeGreaterThanOrEqual(600 - FRAME_SLACK)
    expect(await drawer.dialogOpen()).toBe(false)
  })

  test('under reduced motion Did* events fire after the 100ms cap and the dialog is released', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const drawer = await mountDrawer(page)
    const { present, dismiss } = await timeOpenAndDismiss(drawer)
    expect(await resolvedToken(drawer.el, '--ds-alias-motion-duration-moderate')).toBe('100ms')
    expect(present).toBeGreaterThanOrEqual(100 - FRAME_SLACK)
    expect(dismiss).toBeGreaterThanOrEqual(100 - FRAME_SLACK)
    expect(await drawer.dialogOpen()).toBe(false)
    expect(await drawer.dialogIsModal()).toBe(false)
  })
})

test.describe('backdrop', () => {
  const clickBackdrop = async (page: DsPage, dsDrawer: DsDrawer) => {
    const panel = await dsDrawer.dialog.boundingBox()
    expect(panel).not.toBeNull()
    expect(panel!.y).toBeGreaterThan(20)
    await page.mouse.click(panel!.x + panel!.width / 2, panel!.y / 2)
  }

  test('should close on a backdrop click', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    await dsDrawer.present()
    await dsDrawer.assertToBeOpen()

    await clickBackdrop(page, dsDrawer)

    await dsDrawer.assertToBeClosed()
  })

  test('should stay open on a backdrop click when backdrop-dismiss is false', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer" backdrop-dismiss="false">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    const willDismiss = await dsDrawer.el.spyOnEvent('dsWillDismiss')
    await dsDrawer.present()
    await dsDrawer.assertToBeOpen()

    await clickBackdrop(page, dsDrawer)

    await dsDrawer.assertToBeOpen()
    await expect(willDismiss).toHaveReceivedEventTimes(0)
  })

  test('should stay open on a click inside the panel', async ({ page }) => {
    await page.mount(`
      <ds-drawer id="drawer" label="Drawer">
        <p>Content</p>
      </ds-drawer>
    `)
    const dsDrawer = new DsDrawer(page.locator('ds-drawer'))
    const willDismiss = await dsDrawer.el.spyOnEvent('dsWillDismiss')
    await dsDrawer.present()
    await dsDrawer.assertToBeOpen()

    await page.getByText('Content').click()

    await dsDrawer.assertToBeOpen()
    await expect(willDismiss).toHaveReceivedEventTimes(0)
  })
})
