import {
  DsText,
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  test,
} from '@helvetia-design/playwright'

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-text>Hello World</ds-text>
    `)

    const dsText = new DsText(page.locator('ds-text'))

    await dsText.assertToBeVisible()
    await dsText.assertToContainText('Hello World')
  })

  test('should render a p by default', async ({ page }) => {
    await page.mount(`<ds-text>Hello World</ds-text>`)

    await expect(page.locator('ds-text [part=text]')).toHaveJSProperty('tagName', 'P')
  })

  test('should render a span when inline', async ({ page }) => {
    await page.mount(`<ds-text inline>Hello World</ds-text>`)

    await expect(page.locator('ds-text [part=text]')).toHaveJSProperty('tagName', 'SPAN')
  })

  for (const [attribute, hostClass] of [
    ['size="xs"', 'is-xs'],
    ['size="lg"', 'is-lg'],
    ['size="2xl"', 'is-2xl'],
    ['size="lead"', 'is-lead'],
    ['align="left"', 'is-left'],
    ['align="center"', 'is-center'],
    ['align="right"', 'is-right'],
    ['align="justify"', 'is-justify'],
    ['space="none"', 'has-space-none'],
    ['space="bottom"', 'has-space-bottom'],
    ['space="top"', 'has-space-top'],
    ['space="all"', 'has-space-all'],
  ]) {
    test(`should map ${attribute} to ${hostClass}`, async ({ page }) => {
      await page.mount(`<ds-text ${attribute}>Hello World</ds-text>`)

      await expect(page.locator('ds-text')).toHaveClass(new RegExp(`(^|\\s)${hostClass}(\\s|$)`))
    })
  }
})

test.describe('inverted surface', () => {
  const CASES: [string, string, string][] = [
    ['base', `<ds-text id="auto">A</ds-text>`, `<ds-text id="ref" inverted>A</ds-text>`],
    [
      'color',
      `<ds-text id="auto" color="primary">A</ds-text>`,
      `<ds-text id="ref" color="primary" inverted>A</ds-text>`,
    ],
    ['disabled', `<ds-text id="auto" disabled>A</ds-text>`, `<ds-text id="ref" disabled inverted>A</ds-text>`],
    ['invalid', `<ds-text id="auto" invalid>A</ds-text>`, `<ds-text id="ref" invalid inverted>A</ds-text>`],
    ['.ds-text', `<p id="auto" class="ds-text">A</p>`, `<p id="ref" class="ds-text is-inverted">A</p>`],
    [
      '.ds-text disabled',
      `<p id="auto" class="ds-text is-disabled">A</p>`,
      `<p id="ref" class="ds-text is-inverted-disabled">A</p>`,
    ],
    [
      '.ds-text danger turns inverted danger',
      `<p id="auto" class="ds-text is-danger">A</p>`,
      `<p id="ref" class="ds-text is-inverted-danger">A</p>`,
    ],
  ]

  for (const [name, auto, ref] of CASES) {
    test(`should look as inverted inside a dark surface: ${name}`, async ({ page }) => {
      await page.mount(
        `<div style="--ds-surface: inverted">${auto}</div>${ref}<div id="plain-box">${auto.replace('id="auto"', 'id="plain"')}</div>`,
      )

      await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), ['--_text-color'])
    })
  }

  test('should keep its default look outside a dark surface', async ({ page }) => {
    await page.mount(`<div id="plain-box"><ds-text id="plain">A</ds-text></div><ds-text id="ref" inverted>A</ds-text>`)

    await expectDifferentComputedStyle(page.locator('#plain'), page.locator('#ref'), ['--_text-color'])
  })
})

test('should use the inverted danger color when invalid inside a dark surface', async ({ page }) => {
  await page.mount(`
    <div style="--ds-surface: inverted"><ds-text id="auto" invalid>A</ds-text></div>
    <ds-text id="ref" invalid inverted>A</ds-text>
  `)
  const token = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--ds-text-color-inverted-danger').trim(),
  )

  await expect
    .poll(() => page.locator('#auto').evaluate(n => getComputedStyle(n).getPropertyValue('--_text-color').trim()))
    .toBe(token)
  await expect
    .poll(() => page.locator('#ref').evaluate(n => getComputedStyle(n).getPropertyValue('--_text-color').trim()))
    .toBe(token)
})
