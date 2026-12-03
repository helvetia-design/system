import { DsAccordion, DsList, E2ELocator, expect, test } from '@helvetia-design/playwright'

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

  test.describe('list', () => {
    const row = (group = '', open = false) => `
      <li>
        <ds-accordion list ${group ? `group="${group}"` : ''} ${open ? 'open' : ''}>
          <span slot="summary">Row</span>
          <span slot="content">Content</span>
        </ds-accordion>
      </li>`

    test('should render rows inside ds-list', async ({ page }) => {
      await page.mount(`<ds-list>${row()}${row()}</ds-list>`)

      await new DsList(page.locator('ds-list')).assertToBeVisible()
      await expect(page.locator('ds-list > li > ds-accordion[list]')).toHaveCount(2)
    })

    test('should start closed and open on summary click', async ({ page }) => {
      await page.mount(`<ds-list>${row()}</ds-list>`)
      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))

      await dsAccordion.assertToBeClosed()
      await dsAccordion.clickSummary()
      await dsAccordion.assertToBeOpen()
      await dsAccordion.clickSummary()
      await dsAccordion.assertToBeClosed()
    })

    test('should fire dsToggle once per click', async ({ page }) => {
      await page.mount(`<ds-list>${row()}</ds-list>`)
      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
      const spy = await dsAccordion.el.spyOnEvent('dsToggle')

      await dsAccordion.clickSummary()

      expect(spy).toHaveReceivedEventTimes(1)
    })

    test('should fire dsOpened on open and dsClosed on close', async ({ page }) => {
      await page.mount(`<ds-list>${row()}</ds-list>`)
      const dsAccordion = new DsAccordion(page.locator('ds-accordion'))
      const opened = await dsAccordion.el.spyOnEvent('dsOpened')
      const closed = await dsAccordion.el.spyOnEvent('dsClosed')

      await dsAccordion.clickSummary()
      expect(opened).toHaveReceivedEventTimes(1)
      expect(closed).toHaveReceivedEventTimes(0)

      await dsAccordion.clickSummary()
      expect(opened).toHaveReceivedEventTimes(1)
      expect(closed).toHaveReceivedEventTimes(1)
    })

    test('should honour the open attribute', async ({ page }) => {
      await page.mount(`<ds-list>${row('', true)}</ds-list>`)

      await new DsAccordion(page.locator('ds-accordion')).assertToBeOpen()
    })

    test('should close the other row of the same group when one opens', async ({ page }) => {
      await page.mount(`<ds-list>${row('faq')}${row('faq')}</ds-list>`)
      const first = new DsAccordion(page.locator('ds-accordion').nth(0) as E2ELocator)
      const second = new DsAccordion(page.locator('ds-accordion').nth(1) as E2ELocator)

      await first.clickSummary()
      await first.assertToBeOpen()

      await second.clickSummary()
      await second.assertToBeOpen()
      await first.assertToBeClosed()
    })

    test('should keep rows of different groups open together', async ({ page }) => {
      await page.mount(`<ds-list>${row('a')}${row('b')}</ds-list>`)
      const first = new DsAccordion(page.locator('ds-accordion').nth(0) as E2ELocator)
      const second = new DsAccordion(page.locator('ds-accordion').nth(1) as E2ELocator)

      await first.clickSummary()
      await second.clickSummary()

      await first.assertToBeOpen()
      await second.assertToBeOpen()
    })

    const nested = `
      <ds-list>
        <li>
          <ds-accordion list>
            <span slot="summary">Parent</span>
            <section slot="content">
              <ds-list>
                <li>
                  <ds-accordion list>
                    <span slot="summary">Child</span>
                    <span slot="content">Child content</span>
                  </ds-accordion>
                </li>
              </ds-list>
            </section>
          </ds-accordion>
        </li>
      </ds-list>`

    test('should open a nested row without closing its parent', async ({ page }) => {
      await page.mount(nested)
      const parent = new DsAccordion(page.locator('ds-accordion').nth(0) as E2ELocator)
      const child = new DsAccordion(page.locator('ds-accordion').nth(1) as E2ELocator)

      await parent.clickSummary()
      await parent.assertToBeOpen()

      // the child row lives inside the parent's content slot, not beside it
      await expect(page.locator('ds-list')).toHaveCount(2)
      await expect(page.locator('ds-accordion > section[slot="content"] ds-accordion')).toHaveCount(1)
      await expect(page.locator('ds-list > li > ds-accordion > section ds-list > li')).toHaveCount(1)
      await expect(page.locator('ds-list > li')).toHaveCount(2) // outer row + nested row, none are siblings of the outer row
      await expect(page.locator('ds-list').first().locator(':scope > li')).toHaveCount(1)

      await child.clickSummary()
      await child.assertToBeOpen()
      await parent.assertToBeOpen()
    })

    test('should keep the nested row state when the parent closes and reopens', async ({ page }) => {
      await page.mount(nested)
      const parent = new DsAccordion(page.locator('ds-accordion').nth(0) as E2ELocator)
      const child = new DsAccordion(page.locator('ds-accordion').nth(1) as E2ELocator)

      await parent.clickSummary()
      await child.clickSummary()
      await parent.clickSummary()
      await parent.assertToBeClosed()
      await parent.clickSummary()

      await child.assertToBeOpen()
    })

    test('should not double the border where a nested list ends at the parent content box', async ({ page }) => {
      await page.mount(`
        <ds-list>
          <li>
            <ds-accordion list open>
              <span slot="summary">Parent</span>
              <section slot="content">
                <ds-list>
                  <li>
                    <ds-accordion list>
                      <span slot="summary">Child one</span>
                      <span slot="content">Child content</span>
                    </ds-accordion>
                  </li>
                  <li>
                    <ds-accordion list>
                      <span slot="summary">Child two</span>
                      <span slot="content">Child content</span>
                    </ds-accordion>
                  </li>
                </ds-list>
              </section>
            </ds-accordion>
          </li>
        </ds-list>`)
      const parent = new DsAccordion(page.locator('ds-accordion').first() as E2ELocator)
      const section = page.locator('ds-accordion > section[slot="content"]').first()
      const lastRow = page.locator('ds-accordion > section ds-list > li').last()

      await parent.assertToBeOpen()
      await expect(lastRow).toBeVisible()

      const contentBox = await parent.content.boundingBox()
      const sectionBox = await section.boundingBox()
      const lastRowBox = await lastRow.boundingBox()
      expect(contentBox).not.toBeNull()
      expect(sectionBox).not.toBeNull()
      expect(lastRowBox).not.toBeNull()

      const bottom = (box: { y: number; height: number }) => box.y + box.height

      // The last nested row's bottom line and the parent content box's bottom line are the same line.
      expect(Math.abs(bottom(lastRowBox!) - bottom(contentBox!))).toBeLessThan(1)
      // The wrapper adds nothing below the nested list.
      expect(Math.abs(bottom(lastRowBox!) - bottom(sectionBox!))).toBeLessThan(1)
      await expect(section).toHaveCSS('padding-bottom', '0px')
      await expect(section).toHaveCSS('margin-bottom', '0px')
    })

    test('should let list win over button and title props', async ({ page }) => {
      await page.mount(`
        <ds-list>
          <li>
            <ds-accordion id="plain" list>
              <span slot="summary">Row</span>
              <span slot="content">Content</span>
            </ds-accordion>
          </li>
          <li>
            <ds-accordion
              id="mixed"
              list
              button
              button-color="secondary"
              button-size="lg"
              button-wide
              summary-title
              summary-visual-level="h1"
            >
              <span slot="summary">Row</span>
              <span slot="content">Content</span>
            </ds-accordion>
          </li>
        </ds-list>`)
      const plain = new DsAccordion(page.locator('#plain') as E2ELocator)
      const mixed = new DsAccordion(page.locator('#mixed') as E2ELocator)

      await expect(page.locator('#mixed')).toHaveClass(/is-list/)
      await expect(plain.summary).toBeVisible()
      await expect(mixed.summary).toBeVisible()

      const plainBox = await plain.summary.boundingBox()
      const mixedBox = await mixed.summary.boundingBox()
      expect(Math.abs(mixedBox!.height - plainBox!.height)).toBeLessThan(1)
      expect(Math.abs(mixedBox!.width - plainBox!.width)).toBeLessThan(1)

      const look = (summary: typeof plain.summary) =>
        summary.evaluate(el => {
          const s = getComputedStyle(el)
          return {
            fontSize: s.fontSize,
            fontWeight: s.fontWeight,
            lineHeight: s.lineHeight,
            color: s.color,
            backgroundColor: s.backgroundColor,
            borderRadius: s.borderRadius,
            paddingTop: s.paddingTop,
            paddingBottom: s.paddingBottom,
            paddingLeft: s.paddingLeft,
            paddingRight: s.paddingRight,
          }
        })

      expect(await look(mixed.summary)).toEqual(await look(plain.summary))
    })

    test('should expose list semantics with one listitem per row', async ({ page }) => {
      await page.mount(`<ds-list>${row()}${row()}${row()}</ds-list>`)

      await expect(page.getByRole('list')).toHaveCount(1)
      await expect(page.getByRole('listitem')).toHaveCount(3)
    })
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
})
