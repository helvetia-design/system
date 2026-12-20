import {
  DsItem,
  DsList,
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  test,
} from '@helvetia-design/playwright'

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

    await expect(spy).toHaveReceivedEventTimes(1)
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

    await expect(spy).toHaveReceivedEventTimes(1)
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

  for (const [actionIcon, iconName] of [
    ['link', 'caret-right'],
    ['link-external', 'link'],
    ['download', 'download'],
  ] as const) {
    test(`should render icon "${iconName}" for action-icon="${actionIcon}"`, async ({ page }) => {
      await page.mount(
        `<ds-list><ds-item variant="link" label="Open" href="/x" action-icon="${actionIcon}"></ds-item></ds-list>`,
      )

      await expect(page.locator('ds-item [part=action-icon]')).toHaveAttribute('name', iconName)
    })
  }

  test('should render the label as an h5 by default', async ({ page }) => {
    await page.mount(`<ds-list><ds-item label="Title"></ds-item></ds-list>`)

    await expect(page.locator('ds-item [part=label]')).toHaveJSProperty('tagName', 'H5')
  })

  test('should render the label as an h3 when label-level is h3', async ({ page }) => {
    await page.mount(`<ds-list><ds-item label="Title" label-level="h3"></ds-item></ds-list>`)

    await expect(page.locator('ds-item [part=label]')).toHaveJSProperty('tagName', 'H3')
  })

  test('should set href, target and rel on an enabled link item', async ({ page }) => {
    await page.mount(`
      <ds-list>
        <ds-item variant="link" label="Open" href="/target" target="_blank" rel="noopener"></ds-item>
      </ds-list>
    `)

    const anchor = page.locator('ds-item a')

    await expect(anchor).toHaveAttribute('href', '/target')
    await expect(anchor).toHaveAttribute('target', '_blank')
    await expect(anchor).toHaveAttribute('rel', 'noopener')
  })

  test('should not emit dsClick when a disabled link item is clicked', async ({ page }) => {
    await page.mount(`<ds-list><ds-item variant="link" label="Open" href="/target" disabled></ds-item></ds-list>`)
    const dsItem = new DsItem(page.locator('ds-item'))
    const spy = await dsItem.el.spyOnEvent('dsClick')

    await dsItem.item.dispatchEvent('click')

    await expect(spy).toHaveReceivedEventTimes(0)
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

test.describe('inverted surface', () => {
  const PROPS = ['--_list-item-color', '--_list-item-focus', 'color']
  const CASES: [string, string, string][] = [
    [
      'ds-item',
      `<ds-list><ds-item id="auto">A</ds-item></ds-list>`,
      `<ds-list><ds-item id="ref" inverted>A</ds-item></ds-list>`,
    ],
    [
      'ul.ds-list item',
      `<ul class="ds-list"><li id="auto" class="ds-item">A</li></ul>`,
      `<ul class="ds-list"><li id="ref" class="ds-item is-inverted">A</li></ul>`,
    ],
    [
      'ul.ds-list',
      `<ul class="ds-list"><li id="auto" class="ds-item">A</li></ul>`,
      `<ul class="ds-list is-inverted"><li id="ref" class="ds-item">A</li></ul>`,
    ],
    [
      'ul.unordered-list',
      `<ul id="auto" class="unordered-list"><li>A</li></ul>`,
      `<ul id="ref" class="unordered-list is-inverted"><li>A</li></ul>`,
    ],
    [
      'ol.ordered-list',
      `<ol id="auto" class="ordered-list"><li>A</li></ol>`,
      `<ol id="ref" class="ordered-list is-inverted"><li>A</li></ol>`,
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
