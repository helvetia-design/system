import {
  DsAccordion,
  DsAccordionList,
  DsList,
  E2ELocator,
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  test,
} from '@helvetia-design/playwright'

const row = (group = '', open = false) => `
  <ds-accordion-list ${group ? `group="${group}"` : ''} ${open ? 'open' : ''}>
    <span slot="summary">Row</span>
    <span slot="content">Content</span>
  </ds-accordion-list>`

const rowAt = (page: { locator: (selector: string) => unknown }, index: number) =>
  new DsAccordionList(page.locator(`ds-accordion-list >> nth=${index}`) as E2ELocator)

const bottom = (box: { y: number; height: number }) => box.y + box.height

test.describe('component', () => {
  test('should start closed and open on summary click', async ({ page }) => {
    await page.mount(row())
    const dsAccordion = rowAt(page, 0)

    await dsAccordion.assertToBeVisible()
    await dsAccordion.assertToBeClosed()
    await dsAccordion.clickSummary()
    await dsAccordion.assertToBeOpen()
    await dsAccordion.clickSummary()
    await dsAccordion.assertToBeClosed()
  })

  test('should fire dsToggle once per click', async ({ page }) => {
    await page.mount(row())
    const dsAccordion = rowAt(page, 0)
    const spy = await dsAccordion.el.spyOnEvent('dsToggle')

    await dsAccordion.clickSummary()

    await expect(spy).toHaveReceivedEventTimes(1)
  })

  test('should fire dsOpened on open and dsClosed on close', async ({ page }) => {
    await page.mount(row())
    const dsAccordion = rowAt(page, 0)
    const opened = await dsAccordion.el.spyOnEvent('dsOpened')
    const closed = await dsAccordion.el.spyOnEvent('dsClosed')

    await dsAccordion.clickSummary()
    await expect(opened).toHaveReceivedEventTimes(1)
    await expect(closed).toHaveReceivedEventTimes(0)

    await dsAccordion.clickSummary()
    await expect(opened).toHaveReceivedEventTimes(1)
    await expect(closed).toHaveReceivedEventTimes(1)
  })

  test('should honour the open attribute', async ({ page }) => {
    await page.mount(row('', true))

    await rowAt(page, 0).assertToBeOpen()
  })

  test('should not toggle once disabled', async ({ page }) => {
    await page.mount(`<ds-accordion-list disabled><span slot="summary">Row</span></ds-accordion-list>`)
    const dsAccordion = rowAt(page, 0)
    const spy = await dsAccordion.el.spyOnEvent('dsToggle')

    await expect(dsAccordion.summary).toBeDisabled()
    await dsAccordion.summary.dispatchEvent('click')

    await dsAccordion.assertToBeClosed()
    await expect(spy).toHaveReceivedEventTimes(0)
  })

  test('should close the other row of the same group when one opens', async ({ page }) => {
    await page.mount(`${row('faq')}${row('faq')}`)
    const first = rowAt(page, 0)
    const second = rowAt(page, 1)

    await first.clickSummary()
    await first.assertToBeOpen()

    await second.clickSummary()
    await second.assertToBeOpen()
    await first.assertToBeClosed()
  })

  test('should keep rows of different groups open together', async ({ page }) => {
    await page.mount(`${row('a')}${row('b')}`)
    const first = rowAt(page, 0)
    const second = rowAt(page, 1)

    await first.clickSummary()
    await second.clickSummary()

    await first.assertToBeOpen()
    await second.assertToBeOpen()
  })

  test('should share a group with ds-accordion of the same name', async ({ page }) => {
    await page.mount(`
      <ds-accordion group="faq" open><span slot="summary">Plain</span><span slot="content">Content</span></ds-accordion>
      ${row('faq')}`)
    const plain = new DsAccordion(page.locator('ds-accordion') as E2ELocator)
    const listRow = rowAt(page, 0)

    await listRow.clickSummary()
    await listRow.assertToBeOpen()
    await plain.assertToBeClosed()

    await plain.clickSummary()
    await plain.assertToBeOpen()
    await listRow.assertToBeClosed()
  })

  test('should stack sibling rows without gap or doubled border', async ({ page }) => {
    await page.mount(`${row()}${row()}${row()}`)
    const [first, second, third] = await Promise.all(
      [0, 1, 2].map(i => page.locator('ds-accordion-list').nth(i).boundingBox()),
    )

    // Rows touch: each row owns exactly its bottom line, nothing is added between siblings.
    expect(Math.abs(second!.y - bottom(first!))).toBeLessThan(1)
    expect(Math.abs(third!.y - bottom(second!))).toBeLessThan(1)
    expect(Math.abs(second!.height - first!.height)).toBeLessThan(1)
    expect(Math.abs(second!.width - first!.width)).toBeLessThan(1)
  })

  test('should draw one bottom line below an open row', async ({ page }) => {
    await page.mount(row('', true))
    const dsAccordion = rowAt(page, 0)
    const host = await dsAccordion.el.boundingBox()
    const content = await dsAccordion.content.boundingBox()

    // The line under the open content is the row's last line; nothing sits below it.
    expect(Math.abs(bottom(content!) - bottom(host!))).toBeLessThan(1)
  })

  test.describe('nested rows', () => {
    // Nested rows go straight into the parent's content slot.
    const nested = `
      <ds-accordion-list>
        <span slot="summary">Parent</span>
        <ds-accordion-list slot="content">
          <span slot="summary">Child one</span>
          <span slot="content">Child content</span>
        </ds-accordion-list>
        <ds-accordion-list slot="content">
          <span slot="summary">Child two</span>
          <span slot="content">Child content</span>
        </ds-accordion-list>
      </ds-accordion-list>`

    test('should open a nested row without closing its parent', async ({ page }) => {
      await page.mount(nested)
      const parent = rowAt(page, 0)
      const child = rowAt(page, 1)

      await parent.clickSummary()
      await parent.assertToBeOpen()
      await expect(page.locator('ds-accordion-list > ds-accordion-list[slot="content"]')).toHaveCount(2)

      await child.clickSummary()
      await child.assertToBeOpen()
      await parent.assertToBeOpen()
    })

    test('should keep the nested row state when the parent closes and reopens', async ({ page }) => {
      await page.mount(nested)
      const parent = rowAt(page, 0)
      const child = rowAt(page, 1)

      await parent.clickSummary()
      await child.clickSummary()
      await parent.clickSummary()
      await parent.assertToBeClosed()
      await parent.clickSummary()

      await child.assertToBeOpen()
    })

    test('should indent nested rows while the parent row stays full width', async ({ page }) => {
      await page.mount(nested)
      const parent = rowAt(page, 0)
      const child = rowAt(page, 1)
      await parent.clickSummary()
      await parent.assertToBeOpen()

      const parentSummary = await parent.summary.boundingBox()
      const parentContent = await parent.content.boundingBox()
      const childRow = await child.el.boundingBox()
      const childSummary = await child.summary.boundingBox()

      // The nested row (so its border and summary text) starts right of the parent row.
      expect(childSummary!.x).toBeGreaterThan(parentSummary!.x + 1)
      expect(Math.abs(childRow!.x - childSummary!.x)).toBeLessThan(1)
      // Parent summary and the parent content (with its bottom line) keep the full row width.
      expect(Math.abs(parentContent!.x - parentSummary!.x)).toBeLessThan(1)
      expect(Math.abs(parentContent!.width - parentSummary!.width)).toBeLessThan(1)
      // The nested row ends where the parent row ends.
      expect(Math.abs(childRow!.x + childRow!.width - (parentSummary!.x + parentSummary!.width))).toBeLessThan(1)
    })

    test('should not indent plain content of a row', async ({ page }) => {
      await page.mount(`
        <ds-accordion-list open>
          <span slot="summary">Parent</span>
          <p slot="content">Plain text</p>
        </ds-accordion-list>`)
      const parent = rowAt(page, 0)
      const text = await page.locator('p[slot="content"]').boundingBox()
      const host = await parent.el.boundingBox()

      expect(Math.abs(text!.x - host!.x)).toBeLessThan(1)
    })

    test('should not double the border where the last nested row ends at the parent content box', async ({ page }) => {
      await page.mount(nested.replace('<ds-accordion-list>', '<ds-accordion-list open>'))
      const parent = rowAt(page, 0)
      const lastRow = rowAt(page, 2)

      await parent.assertToBeOpen()
      await expect(lastRow.el).toBeVisible()
      const contentBox = await parent.content.boundingBox()
      const lastRowBox = await lastRow.el.boundingBox()

      // The last nested row's bottom line and the parent content box's bottom line are the same line.
      expect(Math.abs(bottom(lastRowBox!) - bottom(contentBox!))).toBeLessThan(1)
    })
  })

  test.describe('size', () => {
    const sized = (attrs = '') => `<ds-accordion-list ${attrs}><span slot="summary">Row</span></ds-accordion-list>`
    const height = async (page: { locator: (selector: string) => unknown }, index: number) =>
      (await rowAt(page, index).summary.boundingBox())!.height

    test('should be 72px tall standalone with size="lg"', async ({ page }) => {
      await page.mount(`${sized()}${sized('size="lg"')}`)

      await expect(rowAt(page, 1).el).toHaveClass(/is-lg/)
      expect(await height(page, 1)).toBeGreaterThan((await height(page, 0)) + 1)
      expect(Math.round(await height(page, 1))).toBe(72)
    })

    test('should let an explicit size win over the ds-list cascade', async ({ page }) => {
      await page.mount(`<ds-list><li>${sized()}</li><li>${sized('size="lg"')}</li></ds-list>`)

      expect(await height(page, 1)).toBeGreaterThan((await height(page, 0)) + 1)
    })

    test('should let nested rows inherit the size of the parent row', async ({ page }) => {
      await page.mount(`
        <ds-accordion-list size="lg" open>
          <span slot="summary">Parent</span>
          <ds-accordion-list slot="content"><span slot="summary">Child</span></ds-accordion-list>
        </ds-accordion-list>`)

      expect(Math.abs((await height(page, 1)) - (await height(page, 0)))).toBeLessThan(1)
    })
  })

  test.describe('in ds-list', () => {
    const listRow = (group = '') => `<li>${row(group)}</li>`

    test('should render rows inside ds-list with list semantics', async ({ page }) => {
      await page.mount(`<ds-list>${listRow()}${listRow()}${listRow()}</ds-list>`)

      await new DsList(page.locator('ds-list')).assertToBeVisible()
      await expect(page.locator('ds-list > li > ds-accordion-list')).toHaveCount(3)
      await expect(page.getByRole('list')).toHaveCount(1)
      await expect(page.getByRole('listitem')).toHaveCount(3)
    })

    test('should toggle and group rows inside ds-list', async ({ page }) => {
      await page.mount(`<ds-list>${listRow('faq')}${listRow('faq')}</ds-list>`)
      const first = rowAt(page, 0)
      const second = rowAt(page, 1)

      await first.clickSummary()
      await second.clickSummary()

      await second.assertToBeOpen()
      await first.assertToBeClosed()
    })

    test('should take the larger row height from ds-list size="lg"', async ({ page }) => {
      await page.mount(`${row()}<ds-list size="lg">${listRow()}</ds-list>`)
      const standalone = await rowAt(page, 0).summary.boundingBox()
      const large = await rowAt(page, 1).summary.boundingBox()

      expect(large!.height).toBeGreaterThan(standalone!.height + 1)
    })

    test('should still indent a nested ds-list wrapped in a section', async ({ page }) => {
      await page.mount(`
        <ds-list>
          <li>
            <ds-accordion-list open>
              <span slot="summary">Parent</span>
              <section slot="content">
                <ds-list>
                  <li>
                    <ds-accordion-list>
                      <span slot="summary">Child</span>
                      <span slot="content">Child content</span>
                    </ds-accordion-list>
                  </li>
                </ds-list>
              </section>
            </ds-accordion-list>
          </li>
        </ds-list>`)
      const parentSummary = await rowAt(page, 0).summary.boundingBox()
      const childSummary = await rowAt(page, 1).summary.boundingBox()

      expect(childSummary!.x).toBeGreaterThan(parentSummary!.x + 1)
    })
  })
  test.describe('disabled and marker', () => {
    const pair = `
      <ds-accordion-list><span slot="summary">Row</span><span slot="content">Content</span></ds-accordion-list>
      <ds-accordion-list disabled><span slot="summary">Row</span><span slot="content">Content</span></ds-accordion-list>`
    const textColor = (r: DsAccordionList) => r.summary.evaluate(el => getComputedStyle(el).color)
    const markerColor = (r: DsAccordionList) =>
      r.marker.evaluate(el => getComputedStyle(el).getPropertyValue('--icon-color').trim())

    test('should colour the disabled summary and marker differently from the enabled row', async ({ page }) => {
      await page.mount(pair)
      const enabled = rowAt(page, 0)
      const disabled = rowAt(page, 1)

      expect(await textColor(disabled)).not.toBe(await textColor(enabled))
      expect(await markerColor(disabled)).not.toBe(await markerColor(enabled))
    })

    test('should paint the disabled summary and marker in the grey disabled color', async ({ page }) => {
      await page.mount(pair)
      const disabled = rowAt(page, 1)
      const resolve = (el: Element) => {
        const probe = document.createElement('span')
        probe.style.color = getComputedStyle(el).getPropertyValue('--icon-color').trim()
        document.body.append(probe)
        const color = getComputedStyle(probe).color
        probe.remove()
        return color
      }

      expect(await textColor(disabled)).toBe('rgb(116, 116, 116)')
      expect(await disabled.marker.evaluate(resolve)).toBe('rgb(116, 116, 116)')
    })

    test('should keep the inverted disabled summary color', async ({ page }) => {
      await page.mount(
        `<ds-accordion-list inverted disabled><span slot="summary">Row</span><span slot="content">Content</span></ds-accordion-list>`,
      )

      expect(await textColor(rowAt(page, 0))).toBe('rgb(101, 110, 168)')
    })

    test('should not react to hover or press when disabled', async ({ page }) => {
      await page.mount(pair)
      const enabled = rowAt(page, 0)
      const disabled = rowAt(page, 1)
      const resting = await textColor(disabled)

      await enabled.summary.hover()
      expect(await textColor(enabled)).not.toBe(await textColor(disabled))
      await disabled.summary.hover({ force: true })
      expect(await textColor(disabled)).toBe(resting)
      await page.mouse.down()
      expect(await textColor(disabled)).toBe(resting)
      await page.mouse.up()
    })

    test('should not give the content panel a role or aria-labelledby', async ({ page }) => {
      await page.mount(row('', true))
      const content = rowAt(page, 0).content

      await expect(content).not.toHaveAttribute('role', /.*/)
      await expect(content).not.toHaveAttribute('aria-labelledby', /.*/)
    })

    test('should render no marker with marker="none"', async ({ page }) => {
      await page.mount(`<ds-accordion-list marker="none"><span slot="summary">Row</span></ds-accordion-list>`)

      await expect(rowAt(page, 0).marker).toHaveCount(0)
    })

    test('should render the plus marker with marker="plus"', async ({ page }) => {
      await page.mount(`<ds-accordion-list marker="plus"><span slot="summary">Row</span></ds-accordion-list>`)

      await expect(rowAt(page, 0).marker).toHaveClass(/has-marker-plus/)
    })
  })
})

test.describe('inverted surface', () => {
  const PROPS = ['color', '--_accordion-list-color-border-base', '--mod-accordion-focus']
  const CASES: [string, string, string][] = [
    [
      'base',
      `<ds-accordion-list id="auto"><ds-accordion label="A">B</ds-accordion></ds-accordion-list>`,
      `<ds-accordion-list id="ref" inverted><ds-accordion label="A">B</ds-accordion></ds-accordion-list>`,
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
