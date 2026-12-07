import { DsAccordion, expect, mountAnimated, test } from '@helvetia-design/playwright'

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

    expect(spy).toHaveReceivedEventTimes(1)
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

    expect(toggleSpy).toHaveReceivedEventTimes(1)
    expect(closedSpy).toHaveReceivedEventTimes(1)
    await expect(a.el).not.toHaveAttribute('open', '')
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

    expect(spy).toHaveReceivedEventTimes(1)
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

    expect(spy).toHaveReceivedEventTimes(1)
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
    expect(spy).toHaveReceivedEventTimes(0)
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
})
