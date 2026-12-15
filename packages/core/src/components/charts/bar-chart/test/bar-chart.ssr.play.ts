import { renderToString } from '@helvetia-design/core/hydrate'
import { expect, expectScreenshot, setupSsrVisualTest, test, visualBaseline } from '@helvetia-design/playwright'
import { SSR_VARIANTS, TAG } from './bar-chart.variants'

const baseline = visualBaseline(TAG)
const PAGE_URL = `/components/charts/${TAG}/test/${TAG}.visual.html`

const ITEMS = JSON.stringify([
  { name: 'Germany', value: 83 },
  { name: 'USA', value: 311 },
])

const withoutBlocks = (html: string, open: string, close: string) => {
  let result = ''
  let position = 0
  while (position < html.length) {
    const start = html.indexOf(open, position)
    if (start === -1) {
      return result + html.slice(position)
    }
    result += html.slice(position, start)
    const end = html.indexOf(close, start)
    if (end === -1) {
      return result
    }
    position = end + close.length
  }
  return result
}

const render = async (attributes: string) => {
  const { html } = await renderToString(`<ds-bar-chart aria-label="Population" ${attributes}></ds-bar-chart>`, {
    fullDocument: false,
    serializeShadowRoot: 'declarative-shadow-dom',
  })
  return withoutBlocks(withoutBlocks(html ?? '', '<style', '</style>'), '<!--', '-->')
}

// Without `view` the server renders the 600x400 default; the real width exists only after measure() in the browser.
const SERVER_SIZED_VARIANTS = ['fixed-size'] as const

test.describe('ssr', () => {
  SSR_VARIANTS.forEach(variant => {
    test(variant, async ({ page }) => {
      const ssr = await setupSsrVisualTest(page, PAGE_URL, renderToString)

      await ssr.hydrate()
      await expectScreenshot(page.getByTestId(variant), baseline(variant))
    })
  })

  SERVER_SIZED_VARIANTS.forEach(variant => {
    test(`${variant} before hydration`, async ({ page }) => {
      await setupSsrVisualTest(page, PAGE_URL, renderToString)

      await expectScreenshot(page.getByTestId(variant), baseline(variant))
    })
  })
})

test.describe('server markup', () => {
  test('without view the svg uses the 600x400 viewBox', async () => {
    const html = await render(`data='${ITEMS}'`)

    expect(html).toContain('viewBox="0 0 600 400"')
  })

  test('view sets the viewBox', async () => {
    const html = await render(`view="[300,200]" data='${ITEMS}'`)

    expect(html).toContain('viewBox="0 0 300 200"')
    expect(html).not.toContain('viewBox="0 0 600 400"')
  })

  test('the bars and the category names are in the server markup', async () => {
    const html = await render(`data='${ITEMS}'`)

    expect(html.match(/<path[^>]*class="[^"]*ds-bar-chart__bar/g)).toHaveLength(2)
    expect(html).toContain('Germany')
    expect(html).toContain('USA')
  })

  test('the bars are named grid cells in the server markup', async () => {
    const html = await render(`data='${ITEMS}'`)

    expect(html.match(/role="gridcell"/g)).toHaveLength(2)
    expect(html).toMatch(/aria-label="Germany, 83"/)
  })

  test('show-data-table puts the table with one row per bar in the server markup', async () => {
    const html = await render(`show-data-table data='${ITEMS}'`)

    expect(html).toMatch(/<table[^>]*class="[^"]*ds-bar-chart__table/)
    expect(html.match(/<tbody[\s\S]*?<\/tbody>/)?.[0].match(/<tr\b/g)).toHaveLength(2)
  })

  test('without show-data-table there is no table in the server markup', async () => {
    const html = await render(`data='${ITEMS}'`)

    expect(html).not.toMatch(/<table\b/)
  })

  test('the animation class is not set on the server', async () => {
    const html = await render(`data='${ITEMS}'`)

    expect(html).not.toContain('is-animated')
  })

  test('heading and subheading are in the server markup, the heading is an h2 by default', async () => {
    const html = await render(`heading="Chart title" subheading="Subtitle" data='${ITEMS}'`)

    expect(html).toMatch(/<h2[^>]*class="[^"]*ds-bar-chart__heading[^"]*"[^>]*>\s*Chart title\s*<\/h2>/)
    expect(html).toMatch(/class="[^"]*ds-bar-chart__subheading[^"]*"[^>]*>\s*Subtitle\s*</)
  })
})
