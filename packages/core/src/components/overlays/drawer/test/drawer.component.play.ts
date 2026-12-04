import { DsDrawer, expect, test, type DsPage } from '@helvetia-design/playwright'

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

    expect(willPresent).toHaveReceivedEventTimes(1)
    expect(didPresent).toHaveReceivedEventTimes(1)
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

    expect(willDismiss).toHaveReceivedEventTimes(1)
    expect(didDismiss).toHaveReceivedEventTimes(1)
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
      <ds-drawer id="drawer" label="Drawer" closable="false" backdrop-dismiss="false">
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
      <ds-drawer id="drawer" label="Drawer" container="fluid">
        <p>Content</p>
      </ds-drawer>
    `)
    await page.evaluate(() => (document.querySelector('ds-drawer') as any).present())

    const container = page.locator('ds-drawer').locator('.ds-container')
    await expect(container).toHaveClass(/is-fluid/)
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

// Did* events wait for the effective motion token, including the reduced-motion switch in the token CSS.
// Wall-clock upper bounds are flaky under parallel load, so: a long override proves the token is read,
// and under reduce the resolved token proves the cap.
test.describe('motion', () => {
  const mountAnimated = async (page: DsPage, hostStyle = '') => {
    await page.mount(`<div id="host"></div>`)
    await page.waitForFunction(() => (window as any).dsAppReady)
    await page.evaluate(style => {
      ;(window as any).DesignSystem.config.animated = true
      document.querySelector('#host')!.innerHTML = `<ds-drawer style="${style}" label="Drawer"><p>Body</p></ds-drawer>`
    }, hostStyle)
  }

  const timeOpenAndDismiss = (page: DsPage) =>
    page.evaluate(async () => {
      const el = document.querySelector('ds-drawer') as any
      const until = (name: string, action: () => unknown) =>
        new Promise<number>(resolve => {
          const start = performance.now()
          el.addEventListener(name, () => resolve(performance.now() - start), { once: true })
          action()
        })
      const present = await until('dsDidPresent', () => el.present())
      const dismiss = await until('dsDidDismiss', () => el.dismiss())
      const dialog = el.shadowRoot.querySelector('dialog') as HTMLDialogElement
      const moderate = getComputedStyle(el).getPropertyValue('--ds-alias-motion-duration-moderate').trim()
      return { present, dismiss, moderate, open: dialog.open, inert: document.body.matches(':has(dialog:modal)') }
    })

  test('Did* events fire after the moderate token duration', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await mountAnimated(page, '--ds-alias-motion-duration-moderate: 600ms')
    const { present, dismiss, open } = await timeOpenAndDismiss(page)
    expect(present).toBeGreaterThanOrEqual(600)
    expect(dismiss).toBeGreaterThanOrEqual(600)
    expect(open).toBe(false)
  })

  test('under reduced motion Did* events fire after the 100ms cap and the dialog is released', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await mountAnimated(page)
    const { present, dismiss, moderate, open, inert } = await timeOpenAndDismiss(page)
    expect(moderate).toBe('100ms')
    expect(present).toBeGreaterThanOrEqual(100)
    expect(dismiss).toBeGreaterThanOrEqual(100)
    expect(open).toBe(false)
    expect(inert).toBe(false)
  })
})
