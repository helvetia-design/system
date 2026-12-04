import { DsAccordion, expect, test } from '@helvetia-design/playwright'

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

    await expect(dsAccordion.toggle).toBeDisabled()
    await dsAccordion.toggle.dispatchEvent('click')

    await dsAccordion.assertToBeOpen()
    expect(spy).toHaveReceivedEventTimes(0)
  })

  test.describe('toggle button', () => {
    const markup = `
      <ds-accordion>
        <span slot="summary">Title</span>
        <span slot="content">Content</span>
      </ds-accordion>
    `

    test('a click that targets the toggle button opens and closes', async ({ page }) => {
      await page.mount(markup)
      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

      // assistive tech activates the button directly; pointer clicks land on the label above it
      await dsAccordion.toggle.dispatchEvent('click')
      await dsAccordion.assertToBeOpen()

      await dsAccordion.toggle.dispatchEvent('click')
      await dsAccordion.assertToBeClosed()
    })

    test('clicking the summary opens and closes', async ({ page }) => {
      await page.mount(markup)
      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

      await dsAccordion.summary.click()
      await dsAccordion.assertToBeOpen()

      await dsAccordion.summary.click()
      await dsAccordion.assertToBeClosed()
    })

    for (const key of ['Enter', 'Space'] as const) {
      test(`${key} on the focused toggle button opens and closes`, async ({ page }) => {
        await page.mount(markup)
        const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

        await dsAccordion.toggle.focus()
        await page.keyboard.press(key)
        await dsAccordion.assertToBeOpen()

        await page.keyboard.press(key)
        await dsAccordion.assertToBeClosed()
      })
    }
  })

  test.describe('nested interactive summary', () => {
    const markup = `
      <ds-accordion>
        <span slot="summary">Title <a id="link" href="#x">Link</a></span>
        <span slot="content">Content</span>
      </ds-accordion>
    `

    test('toggle button is not an ancestor of the slotted link', async ({ page }) => {
      await page.mount(markup)
      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

      await expect(page.locator('#link')).toBeVisible()
      const nested = await dsAccordion.el.evaluate((el: HTMLElement) => {
        const link = el.querySelector('#link') as HTMLElement
        const button = el.shadowRoot!.querySelector('button') as HTMLElement
        const slot = el.shadowRoot!.querySelector('slot[name="summary"]') as HTMLSlotElement
        return {
          buttonContainsSlot: button.contains(slot),
          buttonContainsLink: button.contains(link),
          assignedToSlot: slot.assignedElements().includes(link.parentElement!),
        }
      })

      expect(nested).toEqual({ buttonContainsSlot: false, buttonContainsLink: false, assignedToSlot: true })
      await expect(dsAccordion.toggle).toHaveAttribute('aria-labelledby', 'label')
      await expect(dsAccordion.toggle).toHaveAttribute('aria-controls', 'content')
    })

    test('clicking the link does not toggle', async ({ page }) => {
      await page.mount(markup)
      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
      const spy = await dsAccordion.el.spyOnEvent('dsToggle')

      await page.locator('#link').click()

      await dsAccordion.assertToBeClosed()
      expect(spy).toHaveReceivedEventTimes(0)
    })

    test('link is a separate tab stop and the button toggles via keyboard', async ({ page }) => {
      await page.mount(markup)
      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

      await page.keyboard.press('Tab')
      await expect(dsAccordion.toggle).toBeFocused()
      await page.keyboard.press('Enter')
      await dsAccordion.assertToBeOpen()

      await page.keyboard.press('Tab')
      await expect(page.locator('#link')).toBeFocused()
    })

    test('clicking non-interactive summary text toggles', async ({ page }) => {
      await page.mount(markup)
      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

      await dsAccordion.summary.click({ position: { x: 5, y: 5 } })

      await dsAccordion.assertToBeOpen()
    })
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
})
