import { renderToString } from '@helvetia-design/core/hydrate'
import {
  expect,
  expectScreenshot,
  renderSsrMarkup,
  setupSsrVisualTest,
  test,
  visualBaseline,
} from '@helvetia-design/playwright'
import { HOST_VARIANTS, TAG } from './area-chart.variants'

const baseline = visualBaseline(TAG)
const PAGE_URL = `/components/charts/${TAG}/test/${TAG}.visual.html`

const RESULTS = JSON.stringify([
  {
    name: 'Revenue',
    series: [
      { name: 1, value: 120 },
      { name: 2, value: 180 },
    ],
  },
  {
    name: 'Costs',
    series: [
      { name: 1, value: 90 },
      { name: 2, value: 110 },
    ],
  },
])

const render = (attributes: string) =>
  renderSsrMarkup(renderToString, `<ds-area-chart aria-label="Revenue" ${attributes}></ds-area-chart>`)

// Without `view` the server renders the 600x400 default; the real width exists only after measure() in the browser.
const SERVER_SIZED_VARIANTS = ['fixed-size'] as const

test.describe('ssr', () => {
  HOST_VARIANTS.forEach(variant => {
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
    const html = await render(`data='${RESULTS}'`)

    expect(html).toContain('viewBox="0 0 600 400"')
  })

  test('view sets the viewBox', async () => {
    const html = await render(`view="[300,200]" data='${RESULTS}'`)

    expect(html).toContain('viewBox="0 0 300 200"')
    expect(html).not.toContain('viewBox="0 0 600 400"')
  })

  test('one area per series is in the server markup', async () => {
    const html = await render(`data='${RESULTS}'`)

    expect(html.match(/<path[^>]*class="[^"]*ds-area-chart__area/g)).toHaveLength(2)
  })

  test('the area paths are closed shapes in the server markup', async () => {
    const html = await render(`data='${RESULTS}'`)

    const paths = html.match(/<path[^>]*class="[^"]*ds-area-chart__area[^"]*"[^>]*>/g) ?? []
    expect(paths).toHaveLength(2)
    paths.forEach(path => expect(path).toMatch(/ d="[^"]*Z"/))
  })

  test('the series are grid rows in the server markup', async () => {
    const html = await render(`data='${RESULTS}'`)

    expect(html.match(/role="row"/g)).toHaveLength(2)
    expect(html).toContain('data-series="Revenue"')
    expect(html).toContain('data-series="Costs"')
  })

  test('the points are named grid cells in the server markup', async () => {
    const html = await render(`data='${RESULTS}'`)

    expect(html.match(/role="gridcell"/g)).toHaveLength(4)
    expect(html).toMatch(/aria-label="Revenue, 2, 180"/)
  })

  test('the legend title is in the server markup', async () => {
    const html = await render(`legend legend-position="right" legend-title="Country" data='${RESULTS}'`)

    expect(html).toContain('ds-area-chart__legend-title')
    expect(html).toContain('Country')
  })

  test('show-data-table puts the table with one row per x value in the server markup', async () => {
    const html = await render(`show-data-table data='${RESULTS}'`)

    expect(html).toMatch(/<table[^>]*class="[^"]*ds-area-chart__table/)
    expect(html.match(/<tbody[\s\S]*?<\/tbody>/)?.[0].match(/<tr\b/g)).toHaveLength(2)
  })

  test('without show-data-table there is no table in the server markup', async () => {
    const html = await render(`data='${RESULTS}'`)

    expect(html).not.toMatch(/<table\b/)
  })

  test('the animation class is not set on the server', async () => {
    const html = await render(`data='${RESULTS}'`)

    expect(html).not.toContain('is-animated')
  })

  test('heading and subheading are in the server markup, the heading is an h2 by default', async () => {
    const html = await render(`heading="Chart title" subheading="Subtitle" data='${RESULTS}'`)

    expect(html).toMatch(/<h2[^>]*class="[^"]*ds-area-chart__heading[^"]*"[^>]*>\s*Chart title\s*<\/h2>/)
    expect(html).toMatch(/class="[^"]*ds-area-chart__subheading[^"]*"[^>]*>\s*Subtitle\s*</)
  })
})
