import {
  DsHeading,
  type DsPage,
  expect,
  expectDifferentComputedStyle,
  expectSameComputedStyle,
  test,
} from '@helvetia-design/playwright'

const settleFrames = (page: DsPage) =>
  page.evaluate(async () => {
    for (let i = 0; i < 10; i++) await new Promise(resolve => requestAnimationFrame(resolve))
  })

test.describe('component', () => {
  test('should have a default slot', async ({ page }) => {
    await page.mount(`
      <ds-heading>Hello World</ds-heading>
    `)

    const dsHeading = new DsHeading(page.locator('ds-heading'))

    await dsHeading.assertToBeVisible()
    await dsHeading.assertToContainText('Hello World')
  })

  test.describe('auto-level', () => {
    const LONG_TEXT = 'A very long heading text that has to wrap onto several lines inside a narrow container'

    test('should keep its size when the heading fits on one line', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await page.mount(`
        <div style="width: 1000px">
          <ds-heading level="h2" auto-level="h4">Title</ds-heading>
        </div>
      `)
      await page.waitForChanges()
      await settleFrames(page)

      await expect(page.locator('ds-heading')).toHaveClass(/(^|\s)is-2xl(\s|$)/)
    })

    test('should keep a valid size class when auto-level is larger than level', async ({ page }) => {
      await page.mount(`
        <div style="width: 80px">
          <ds-heading level="h3" auto-level="h1">${LONG_TEXT}</ds-heading>
        </div>
      `)
      await page.waitForChanges()
      await settleFrames(page)

      await expect(page.locator('ds-heading')).toHaveClass(/(^|\s)is-(5xl|4xl|3xl|2xl|xl|lg|md|base)(\s|$)/)
    })

    test('should step down to the size of auto-level and stop there', async ({ page }) => {
      await page.mount(`
        <div style="width: 80px">
          <ds-heading level="h1" auto-level="h3">${LONG_TEXT}</ds-heading>
        </div>
      `)
      await page.waitForChanges()
      await settleFrames(page)

      await expect(page.locator('ds-heading')).toHaveClass(/(^|\s)is-xl(\s|$)/)
    })
  })

  test('should let the public --heading-mt override the space margin', async ({ page }) => {
    await page.mount(`
      <div style="--heading-mt: 30px">
        <ds-heading space="bottom">Hello World</ds-heading>
      </div>
    `)

    await expect(page.locator('ds-heading')).toHaveCSS('margin-top', '30px')
  })

  for (const [level, tag] of [
    ['display', 'h1'],
    ['display-2', 'h1'],
    ['h1', 'h1'],
    ['h2', 'h2'],
    ['h3', 'h3'],
    ['h4', 'h4'],
    ['h5', 'h5'],
    ['span', 'span'],
    ['p', 'p'],
  ]) {
    test(`should render level ${level} as ${tag}`, async ({ page }) => {
      await page.mount(`<ds-heading level="${level}">Hello World</ds-heading>`)

      await expect(page.locator('ds-heading [part="heading"]')).toHaveJSProperty('tagName', tag.toUpperCase())
    })
  }

  test('should keep the level tag and use the visual-level size', async ({ page }) => {
    await page.mount(`<ds-heading level="h1" visual-level="h3">Hello World</ds-heading>`)

    await expect(page.locator('ds-heading [part="heading"]')).toHaveJSProperty('tagName', 'H1')
    await expect(page.locator('ds-heading')).toHaveClass(/(^|\s)is-xl(\s|$)/)
    await expect(page.locator('ds-heading')).not.toHaveClass(/(^|\s)is-3xl(\s|$)/)
  })

  test('should add the has-no-wrap class when no-wrap is set', async ({ page }) => {
    await page.mount(`<ds-heading no-wrap>Hello World</ds-heading>`)

    await expect(page.locator('ds-heading')).toHaveClass(/(^|\s)has-no-wrap(\s|$)/)
  })

  test('should add the is-subtitle class when subtitle is set', async ({ page }) => {
    await page.mount(`<ds-heading subtitle>Hello World</ds-heading>`)

    await expect(page.locator('ds-heading')).toHaveClass(/(^|\s)is-subtitle(\s|$)/)
  })
})

test.describe('inverted surface', () => {
  const CASES: [string, string, string][] = [
    ['base', `<ds-heading id="auto">A</ds-heading>`, `<ds-heading id="ref" inverted>A</ds-heading>`],
    ['.ds-heading', `<h2 id="auto" class="ds-heading">A</h2>`, `<h2 id="ref" class="ds-heading is-inverted">A</h2>`],
  ]

  for (const [name, auto, ref] of CASES) {
    test(`should look as inverted inside a dark surface: ${name}`, async ({ page }) => {
      await page.mount(
        `<div style="--ds-surface: inverted">${auto}</div>${ref}<div id="plain-box">${auto.replace('id="auto"', 'id="plain"')}</div>`,
      )

      await expectSameComputedStyle(page.locator('#auto'), page.locator('#ref'), ['--_heading-color'])
    })
  }

  test('should keep its default look outside a dark surface', async ({ page }) => {
    await page.mount(
      `<div id="plain-box"><ds-heading id="plain">A</ds-heading></div><ds-heading id="ref" inverted>A</ds-heading>`,
    )

    await expectDifferentComputedStyle(page.locator('#plain'), page.locator('#ref'), ['--_heading-color'])
  })
})
