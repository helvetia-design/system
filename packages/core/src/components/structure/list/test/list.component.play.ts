import { DsItem, DsList, expect, test } from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should render a content-only item at the row min-height', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item><div slot="content">Content</div></ds-item>
      </ds-list>
    `)

    const box = await page.locator('ds-item').boundingBox()
    expect(box?.height).toBe(56)
  })

  test('should not render a download attribute on a link item without download', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item variant="link" label="Open" href="/target"></ds-item>
      </ds-list>
    `)

    await expect(page.locator('ds-item a')).not.toHaveAttribute('download')
  })

  test('should render the download attribute on a link item with download', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item variant="link" label="Download" href="/file.pdf" download="file.pdf"></ds-item>
      </ds-list>
    `)

    await expect(page.locator('ds-item a')).toHaveAttribute('download', 'file.pdf')
  })

  test('should render an empty download attribute on a link item with a bare download', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item variant="link" label="Download" href="/file.pdf" download></ds-item>
      </ds-list>
    `)

    await expect(page.locator('ds-item a')).toHaveAttribute('download', '')
  })

  test('should render ds-list', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item label="Item 1"></ds-item>
      </ds-list>
    `)

    const dsList = new DsList(page.locator('ds-list'))

    await dsList.assertToBeVisible()
  })

  test('should render ds-item', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item label="Item 1"></ds-item>
      </ds-list>
    `)

    const dsItem = new DsItem(page.locator('ds-item'))

    await dsItem.assertToBeVisible()
  })

  test('should fire dsClick event on button variant', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item variant="button" label="Item 1"></ds-item>
      </ds-list>
    `)

    const dsItem = new DsItem(page.locator('ds-item'))
    const spy = await dsItem.el.spyOnEvent('dsClick')

    await dsItem.clickItem()

    expect(spy).toHaveReceivedEventTimes(1)
  })

  test('should fire dsClick event on link variant without preventing navigation', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item variant="link" label="Item 1" href="#target"></ds-item>
      </ds-list>
    `)

    const dsItem = new DsItem(page.locator('ds-item'))
    const spy = await dsItem.el.spyOnEvent('dsClick')

    await dsItem.clickItem()

    expect(spy).toHaveReceivedEventTimes(1)
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#target')
  })

  test('should not render a focusable link on a disabled link item', async ({ page }) => {
    await page.mount(`
      <button id="before">Before</button>
      <ds-list>
        <ds-item variant="link" label="Open" href="/target" target="_blank" disabled></ds-item>
      </ds-list>
      <button id="after">After</button>
    `)

    const anchor = page.locator('ds-item a')

    await expect(anchor).not.toHaveAttribute('href')
    await expect(anchor).not.toHaveAttribute('target')
    await expect(anchor).toHaveAttribute('aria-disabled', 'true')
    await expect(anchor).toHaveAttribute('role', 'link')
    await expect(anchor).not.toHaveAttribute('tabindex')

    await page.locator('#before').focus()
    await page.keyboard.press('Tab')

    await expect(page.locator('#after')).toBeFocused()
  })

  test('should render a div for an empty variant', async ({ page }) => {
    await page.mount(`<ds-list><ds-item variant="" label="Plain"></ds-item></ds-list>`)

    await expect(page.locator('ds-item [part=item]')).toHaveJSProperty('tagName', 'DIV')
  })

  test('should render the caret icon for an empty action-icon on a link item', async ({ page }) => {
    await page.mount(`<ds-list><ds-item variant="link" label="Open" href="/x" action-icon=""></ds-item></ds-list>`)

    await expect(page.locator('ds-item [part=action-icon]')).toHaveAttribute('name', 'caret-right')
  })

  test('should apply --list-item-border-color to the bottom border of a ds-item', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item label="Item 1" style="--list-item-border-color: rgb(255, 0, 0)"></ds-item>
      </ds-list>
    `)

    const borderColor = await page
      .locator('ds-item [part=item]')
      .evaluate(el => getComputedStyle(el, '::after').backgroundColor)

    expect(borderColor).toBe('rgb(255, 0, 0)')
  })

  test('should still apply the deprecated --list-item-border-color-base to a ds-item', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item label="Item 1" style="--list-item-border-color-base: rgb(255, 0, 0)"></ds-item>
      </ds-list>
    `)

    const borderColor = await page
      .locator('ds-item [part=item]')
      .evaluate(el => getComputedStyle(el, '::after').backgroundColor)

    expect(borderColor).toBe('rgb(255, 0, 0)')
  })

  for (const { name, markup } of [
    { name: 'inside an inverted ds-list', markup: '<ds-list inverted><ds-item label="Item 1"></ds-item></ds-list>' },
    { name: 'with inverted set', markup: '<ds-list><ds-item inverted label="Item 1"></ds-item></ds-list>' },
  ]) {
    test(`should use the inverted border color token for a ds-item ${name}`, async ({ page }) => {
      await page.mount(markup)

      const { actual, expected } = await page.locator('ds-item [part=item]').evaluate(el => {
        const probe = document.createElement('div')
        probe.style.background = 'var(--ds-list-item-inverted-color-border-base)'
        document.body.appendChild(probe)
        const expected = getComputedStyle(probe).backgroundColor
        probe.remove()
        return { actual: getComputedStyle(el, '::after').backgroundColor, expected }
      })

      expect(expected).not.toBe('rgba(0, 0, 0, 0)')
      expect(actual).toBe(expected)
    })
  }
})
