import {
  DsAccordion,
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  mountAnimated,
  test,
} from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should render ds-accordion', async ({ page }) => {
    await page.mount(`
      <ds-accordion>
        <span slot="summary">Title</span>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

    await dsAccordion.assertToBeVisible()
  })

  test('should fire dsToggle event', async ({ page }) => {
    await page.mount(`
      <ds-accordion>
        <span slot="summary">Title</span>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
    const spy = await dsAccordion.el.spyOnEvent('dsToggle')

    await dsAccordion.clickSummary()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('should emit dsToggle and dsClosed when closed by another accordion in the group', async ({ page }) => {
    await page.mount(`
      <ds-accordion id="a" group="g" open>
        <span slot="summary">A</span>
        <span slot="content">Content A</span>
      </ds-accordion>
      <ds-accordion id="b" group="g">
        <span slot="summary">B</span>
        <span slot="content">Content B</span>
      </ds-accordion>
    `)

    const a = new DsAccordion(page.locator('ds-accordion#a'))
    const b = new DsAccordion(page.locator('ds-accordion#b'))
    const toggleSpy = await a.el.spyOnEvent('dsToggle')
    const closedSpy = await a.el.spyOnEvent('dsClosed')

    await b.clickSummary()

    await expect(toggleSpy).toHaveReceivedEventTimes(1)
    await expect(closedSpy).toHaveReceivedEventTimes(1)
    await expect(a.el).not.toHaveAttribute('open', '')
  })

  test('should not toggle when a slotted button in the summary is clicked', async ({ page }) => {
    await page.mount(`
      <ds-accordion>
        <button slot="summary" type="button">Action</button>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
    const spy = await dsAccordion.el.spyOnEvent('dsToggle')

    await page.locator('ds-accordion button[slot="summary"]').click()

    await dsAccordion.assertToBeClosed()
    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('should not toggle when a slotted checkbox in the summary is clicked', async ({ page }) => {
    await page.mount(`
      <ds-accordion>
        <ds-checkbox slot="summary" label="Accept"></ds-checkbox>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
    const spy = await dsAccordion.el.spyOnEvent('dsToggle')

    await page.locator('ds-accordion ds-checkbox').click()

    await dsAccordion.assertToBeClosed()
    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('should keep an ungrouped accordion open when a grouped accordion opens', async ({ page }) => {
    await page.mount(`
      <ds-accordion id="ungrouped" open>
        <span slot="summary">Ungrouped</span>
        <span slot="content">Content</span>
      </ds-accordion>
      <ds-accordion id="a" group="g">
        <span slot="summary">A</span>
        <span slot="content">Content A</span>
      </ds-accordion>
      <ds-accordion id="b" group="g">
        <span slot="summary">B</span>
        <span slot="content">Content B</span>
      </ds-accordion>
    `)

    const ungrouped = new DsAccordion(page.locator('#ungrouped'))
    const a = new DsAccordion(page.locator('#a'))
    const b = new DsAccordion(page.locator('#b'))

    await a.clickSummary()

    await a.assertToBeOpen()
    await ungrouped.assertToBeOpen()

    await b.clickSummary()

    await b.assertToBeOpen()
    await a.assertToBeClosed()
    await ungrouped.assertToBeOpen()
  })

  test('should keep an ungrouped accordion open when another ungrouped accordion opens', async ({ page }) => {
    await page.mount(`
      <ds-accordion id="first" open>
        <span slot="summary">First</span>
        <span slot="content">Content</span>
      </ds-accordion>
      <ds-accordion id="second">
        <span slot="summary">Second</span>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const first = new DsAccordion(page.locator('#first'))
    const second = new DsAccordion(page.locator('#second'))

    await second.clickSummary()

    await second.assertToBeOpen()
    await first.assertToBeOpen()
  })

  test('should show the open and close label on the button summary', async ({ page }) => {
    await page.mount(`
      <ds-accordion button button-label-open="Close details" button-label-close="Show details">
        <p slot="content">Content</p>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

    await expect(dsAccordion.summary).toHaveText('Show details')

    await dsAccordion.clickSummary()
    await expect(dsAccordion.summary).toHaveText('Close details')

    await dsAccordion.clickSummary()
    await expect(dsAccordion.summary).toHaveText('Show details')
  })

  test('should fire dsOpened event', async ({ page }) => {
    await page.mount(`
      <ds-accordion>
        <span slot="summary">Title</span>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
    const spy = await dsAccordion.el.spyOnEvent('dsOpened')

    await dsAccordion.clickSummary()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('should assert open and closed state', async ({ page }) => {
    await page.mount(`
      <ds-accordion>
        <span slot="summary">Title</span>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

    await dsAccordion.assertToBeClosed()

    await dsAccordion.clickSummary()

    await dsAccordion.assertToBeOpen()
  })

  test('should fire dsClosed event', async ({ page }) => {
    await page.mount(`
      <ds-accordion>
        <span slot="summary">Title</span>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
    const spy = await dsAccordion.el.spyOnEvent('dsClosed')

    await dsAccordion.clickSummary() // open
    await dsAccordion.clickSummary() // close

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('should not close on click once disabled', async ({ page }) => {
    await page.mount(`
      <ds-accordion open>
        <span slot="summary">Title</span>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
    const spy = await dsAccordion.el.spyOnEvent('dsToggle')
    await dsAccordion.assertToBeOpen()

    await dsAccordion.el.evaluate((el: HTMLDsAccordionElement) => (el.disabled = true))
    await page.waitForChanges()

    await expect(dsAccordion.summary).toBeDisabled()
    await dsAccordion.summary.dispatchEvent('click')

    await dsAccordion.assertToBeOpen()
    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('should paint the icon of an inverted button in the button text color', async ({ page }) => {
    await page.mount(`
      <div class="bg-primary p-base">
        <ds-accordion inverted button button-label-open="Close" button-label-close="Open">
          <p slot="content">Content</p>
        </ds-accordion>
      </div>
    `)
    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
    const icon = dsAccordion.marker.locator('svg path').first()

    const textColor = await dsAccordion.summary.evaluate(el => getComputedStyle(el).color)
    const iconColor = await icon.evaluate(el => getComputedStyle(el).fill)

    expect(iconColor).toBe(textColor)
  })

  test('should hide the marker in button mode when marker is none', async ({ page }) => {
    await page.mount(`
      <ds-accordion button marker="none" button-label-open="Close" button-label-close="Open">
        <p slot="content">Content</p>
      </ds-accordion>
    `)
    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

    await expect(dsAccordion.summary).toBeVisible()
    await expect(dsAccordion.marker).toHaveCount(0)
  })

  for (const [marker, closedIcon, openIcon] of [
    ['', 'caret-down', 'caret-down'],
    ['plus', 'plus', 'plus'],
    ['plus-minus', 'plus', 'minus'],
  ] as const) {
    test(`should show the ${closedIcon} marker closed and the ${openIcon} marker open for marker "${marker}"`, async ({
      page,
    }) => {
      await page.mount(`
        <ds-accordion${marker ? ` marker="${marker}"` : ''}>
          <span slot="summary">Title</span>
          <span slot="content">Content</span>
        </ds-accordion>
      `)

      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

      await expect(dsAccordion.marker).toHaveAttribute('name', closedIcon)
      await dsAccordion.clickSummary()
      await dsAccordion.assertToBeOpen()
      await expect(dsAccordion.marker).toHaveAttribute('name', openIcon)
      await dsAccordion.clickSummary()
      await dsAccordion.assertToBeClosed()
      await expect(dsAccordion.marker).toHaveAttribute('name', closedIcon)
    })
  }

  test('should hide the marker when marker is none outside button mode', async ({ page }) => {
    await page.mount(`
      <ds-accordion marker="none">
        <span slot="summary">Title</span>
        <span slot="content">Content</span>
      </ds-accordion>
    `)

    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

    await expect(dsAccordion.summary).toBeVisible()
    await expect(dsAccordion.marker).toHaveCount(0)
  })

  test('should set is-button on the host in button mode without button icons', async ({ page }) => {
    await page.mount(`
      <ds-accordion button button-label-open="Close" button-label-close="Open">
        <p slot="content">Content</p>
      </ds-accordion>
    `)

    await expect(page.locator('ds-accordion')).toHaveClass(/is-button/)
  })

  test('should rotate the default caret in button mode when opened, but not custom button icons', async ({ page }) => {
    await page.mount(`
      <ds-accordion id="caret" button button-label-open="Close" button-label-close="Open">
        <p slot="content">Content</p>
      </ds-accordion>
      <ds-accordion id="icon" button button-icon-open="minus" button-icon-close="plus" button-label-open="Close" button-label-close="Open">
        <p slot="content">Content</p>
      </ds-accordion>
    `)
    const caret = new DsAccordion(page.locator('#caret'))
    const icon = new DsAccordion(page.locator('#icon'))
    const transform = (d: DsAccordion) => d.marker.evaluate(el => getComputedStyle(el).transform)

    await caret.summary.click()
    await icon.summary.click()
    await caret.assertToBeOpen()
    await icon.assertToBeOpen()

    await expect.poll(() => transform(caret)).toBe('matrix(-1, 0, 0, -1, 0, 0)')
    expect(await transform(icon)).toBe('none')
  })

  test('should map the deprecated button-size xl to lg and warn once', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', msg => msg.type() === 'warning' && warnings.push(msg.text()))
    await page.mount(`
      <ds-accordion button button-size="xl" button-label-open="Close" button-label-close="Open">
        <p slot="content">Content</p>
      </ds-accordion>
    `)
    const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

    await expect(dsAccordion.summary).toHaveClass(/is-lg/)
    await expect(dsAccordion.summary).not.toHaveClass(/is-xl/)
    await dsAccordion.clickSummary()
    expect(warnings.filter(w => w.includes('xl'))).toHaveLength(1)
  })

  test.describe('is-animating', () => {
    const MARKUP = `<ds-accordion><span slot="summary">Details</span><p slot="content"><a href="#more">More</a></p></ds-accordion>`
    // Click, wait two frames for the render, fire `fire` inside the page, wait two more, report the class.
    const toggleAndFire = async (page: any, fire: string, duration?: string) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await mountAnimated(page, MARKUP)
      if (duration)
        await page.evaluate(
          (d: string) => document.documentElement.style.setProperty('--ds-alias-motion-duration-moderate', d),
          duration,
        )
      return page.locator('ds-accordion').evaluate(async (host: HTMLElement, fire: string) => {
        const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
        host.shadowRoot!.querySelector<HTMLElement>('#summary')!.click()
        await frames()
        const before = host.classList.contains('is-animating')
        new Function('host', fire)(host)
        await frames()
        return { before, after: host.classList.contains('is-animating') }
      }, fire)
    }

    test('keeps is-animating when a transitionend bubbles up from slotted content', async ({ page }) => {
      const r = await toggleAndFire(
        page,
        `host.querySelector('a').dispatchEvent(new TransitionEvent('transitionend', { bubbles: true, composed: true }))`,
      )
      expect(r).toEqual({ before: true, after: true })
    })

    test('never sets is-animating when the transition duration is 0', async ({ page }) => {
      const r = await toggleAndFire(
        page,
        `document.documentElement.style.removeProperty('--ds-alias-motion-duration-moderate')`,
        '0ms',
      )
      expect(r.before).toBe(false)
    })

    test('clears is-animating when the content transition is cancelled', async ({ page }) => {
      const r = await toggleAndFire(
        page,
        `host.shadowRoot.querySelector('#content').dispatchEvent(new TransitionEvent('transitioncancel'))`,
      )
      expect(r).toEqual({ before: true, after: false })
    })
  })

  test('should style the button-mode summary as disabled', async ({ page }) => {
    await page.mount(`
      <ds-accordion button button-label-close="Open" button-label-open="Close"></ds-accordion>
      <ds-accordion button button-label-close="Open" button-label-open="Close" disabled></ds-accordion>
    `)

    const enabled = new DsAccordion(page.locator('ds-accordion >> nth=0'))
    const disabled = new DsAccordion(page.locator('ds-accordion >> nth=1'))

    await expect(disabled.summary).toHaveClass(/is-disabled/)
    await expect(enabled.summary).not.toHaveClass(/is-disabled/)
    // The disabled style changes the text color, not the background.
    const color = (d: DsAccordion) => d.summary.evaluate(el => getComputedStyle(el).color)
    expect(await color(disabled)).not.toBe(await color(enabled))
  })

  test('should colour the plain disabled summary and marker differently from the enabled one', async ({ page }) => {
    await page.mount(`
      <ds-accordion><span slot="summary">Title</span><span slot="content">Content</span></ds-accordion>
      <ds-accordion disabled><span slot="summary">Title</span><span slot="content">Content</span></ds-accordion>
    `)
    const enabled = new DsAccordion(page.locator('ds-accordion >> nth=0'))
    const disabled = new DsAccordion(page.locator('ds-accordion >> nth=1'))
    const text = (d: DsAccordion) => d.summary.evaluate(el => getComputedStyle(el).color)
    const marker = (d: DsAccordion) =>
      d.marker.evaluate(el => getComputedStyle(el).getPropertyValue('--icon-color').trim())

    expect(await text(disabled)).not.toBe(await text(enabled))
    expect(await marker(disabled)).not.toBe(await marker(enabled))
  })

  test('should paint the disabled summary and marker in the grey disabled color', async ({ page }) => {
    await page.mount(`
      <ds-accordion disabled><span slot="summary">Title</span><span slot="content">Content</span></ds-accordion>
    `)
    const disabled = new DsAccordion(page.locator('ds-accordion'))

    expect(await disabled.summary.evaluate(el => getComputedStyle(el).color)).toBe('rgb(116, 116, 116)')
    expect(await disabled.marker.evaluate(resolvedIconColor)).toBe('rgb(116, 116, 116)')
  })

  test('should keep the inverted disabled summary color', async ({ page }) => {
    await page.mount(`
      <ds-accordion inverted disabled><span slot="summary">Title</span><span slot="content">Content</span></ds-accordion>
    `)
    const disabled = new DsAccordion(page.locator('ds-accordion'))

    expect(await disabled.summary.evaluate(el => getComputedStyle(el).color)).toBe('rgb(101, 110, 168)')
  })
})

// Resolves the `--icon-color` custom property to a computed rgb() string.
const resolvedIconColor = (el: Element) => {
  const probe = document.createElement('span')
  probe.style.color = getComputedStyle(el).getPropertyValue('--icon-color').trim()
  document.body.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}

test.describe('inverted surface', () => {
  const PROPS = ['color', '--mod-accordion-summary-color', '--mod-accordion-marker-color', '--mod-accordion-focus']
  const CASES: [string, string, string][] = [
    [
      'base',
      `<ds-accordion id="auto" label="A">B</ds-accordion>`,
      `<ds-accordion id="ref" label="A" inverted>B</ds-accordion>`,
    ],
  ]

  for (const [name, auto, ref] of CASES) {
    test(`should look as inverted inside a dark surface: ${name}`, async ({ page }) => {
      await page.mount(
        `<div style="--ds-surface: inverted">${auto}</div>${ref}<div id="plain-box">${auto.replace('id="auto"', 'id="plain"')}</div>`,
      )

      await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), PROPS)
      await expectDifferentComputedStyle(page.locator('#plain'), page.locator('#ref'), PROPS)
    })
  }
})

test('should look as inverted inside a dark surface in button mode', async ({ page }) => {
  const BUTTON = [
    '--_button-color-text',
    '--_button-color-background',
    '--_button-color-border',
    '--_button-focus-shadow',
  ]
  await page.mount(`
    <div style="--ds-surface: inverted">
      <ds-accordion id="auto" button><div slot="summary">A</div><div slot="content">B</div></ds-accordion>
    </div>
    <ds-accordion id="ref" button inverted><div slot="summary">A</div><div slot="content">B</div></ds-accordion>
    <ds-accordion id="plain" button><div slot="summary">A</div><div slot="content">B</div></ds-accordion>
  `)

  await expectSameComputedStyle(page.locator('#auto #summary'), page.locator('#ref #summary'), BUTTON)
  await expectDifferentComputedStyle(page.locator('#plain #summary'), page.locator('#ref #summary'), BUTTON)
})
