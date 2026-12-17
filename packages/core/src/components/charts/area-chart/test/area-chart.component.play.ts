import type { Page } from '@playwright/test'
import { DsAreaChart, expect, test } from '@helvetia-design/playwright'

const english = (page: Page) =>
  page.evaluate(() => {
    ;(window as any).DesignSystem.config.language = 'en'
  })

const enableChartLogger = (page: Page) =>
  page.evaluate(() => {
    ;(window as any).DesignSystem.config.logger = {
      components: ['area-chart'],
      custom: true,
      lifecycle: false,
      render: false,
      event: false,
    }
  })

const trackConsole = (page: Page) => {
  const messages: string[] = []
  page.on('console', message => messages.push(message.text()))
  return (...parts: string[]) => messages.filter(text => parts.every(part => text.includes(part))).length
}

const COUNTRIES = [
  {
    name: 'Germany',
    series: [
      { name: 2010, value: 7300 },
      { name: 2011, value: 8940 },
      { name: 2012, value: 8200 },
    ],
  },
  {
    name: 'France',
    series: [
      { name: 2010, value: 5800 },
      { name: 2011, value: 6200 },
      { name: 2012, value: 6500 },
    ],
  },
  {
    name: 'Small',
    series: [
      { name: 2010, value: 300 },
      { name: 2011, value: 400 },
      { name: 2012, value: 350 },
    ],
  },
]

const mount = (attributes = '', data: unknown = COUNTRIES) =>
  `<ds-area-chart aria-label="Population" view="[600,400]" animations="false" ${attributes} data='${JSON.stringify(data)}'></ds-area-chart>`

const pathBox = async (chart: DsAreaChart, name: string) => (await chart.area(name).boundingBox())!

test.describe('rendering', () => {
  test('renders with defaults and without errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })

    await page.mount(`<ds-area-chart aria-label="Empty"></ds-area-chart>`)
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.chart).toBeVisible()
    await expect(chart.areas).toHaveCount(0)
    await expect(chart.legend).toHaveCount(0)
    await expect(chart.summary).toHaveText('Keine Daten')
    await expect(chart.el.locator('.ds-area-chart__empty')).toHaveText('Keine Daten')
    expect(errors).toEqual([])
  })

  test('draws one filled area per series in data order, later series on top', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.areas).toHaveCount(3)
    const order = await chart.areas.evaluateAll(paths => paths.map(path => path.getAttribute('data-series')))
    expect(order).toEqual(['Germany', 'France', 'Small'])
    const style = await chart
      .area('Germany')
      .evaluate(path => ({ fill: getComputedStyle(path).fill, stroke: getComputedStyle(path).stroke }))
    expect(style.fill).not.toBe('none')
    expect(style.stroke).toBe('none')
  })

  test('fills the areas opaque, at the area opacity token', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    const opacity = await chart.area('Germany').evaluate(path => getComputedStyle(path).fillOpacity)
    expect(Number(opacity)).toBe(1)
  })

  test('draws grid lines but no line, no range band and no always-on markers by default', async ({ page }) => {
    const data = [
      {
        name: 'A',
        series: [
          { name: 1, value: 10, min: 5, max: 15 },
          { name: 2, value: 20 },
        ],
      },
    ]
    await page.mount(mount('', data))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.areas).toHaveCount(1)
    await expect(chart.el.locator('.ds-area-chart__line, .ds-area-chart__range, .ds-area-chart__marker')).toHaveCount(0)
    await expect(chart.yTickTexts.first()).toBeVisible()
    await expect(chart.gridLines).toHaveCount(await chart.yTickTexts.count())
  })

  test('show-grid-lines draws the grid lines', async ({ page }) => {
    await page.mount(mount('show-grid-lines'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.gridLines.first()).toBeAttached()
  })

  test('an area reaches from the plot bottom up to its values', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    const germany = await pathBox(chart, 'Germany')
    const small = await pathBox(chart, 'Small')
    expect(Math.abs(germany.y + germany.height - (small.y + small.height))).toBeLessThan(1)
    expect(germany.height).toBeGreaterThan(small.height * 10)
  })

  test('negative values grow below the zero line', async ({ page }) => {
    const data = [
      {
        name: 'A',
        series: [
          { name: 1, value: 20 },
          { name: 2, value: -20 },
          { name: 3, value: 20 },
        ],
      },
    ]
    await page.mount(mount('', data))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    const zeroTick = chart.yTickTexts.filter({ hasText: /^0$/ })
    await expect(zeroTick).toHaveCount(1)
    const area = await pathBox(chart, 'A')
    const zero = (await zeroTick.boundingBox())!
    const zeroY = zero.y + zero.height / 2
    expect(area.y).toBeLessThan(zeroY)
    expect(area.y + area.height).toBeGreaterThan(zeroY + 10)
  })

  test('a gap in the data splits the area', async ({ page }) => {
    const data = [{ name: 'A', series: [1, 2, 3, 4, 5].map(name => ({ name, value: name === 3 ? null : name * 10 })) }]
    await page.mount(mount('', data))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    const d = (await chart.area('A').getAttribute('d'))!
    expect(d.match(/M/g)).toHaveLength(2)
  })

  test('curve basis and step change the area edge, an unknown curve logs and draws linear', async ({ page }) => {
    await page.mount(mount())
    await enableChartLogger(page)
    const count = trackConsole(page)
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    const linear = await chart.area('Germany').getAttribute('d')
    await chart.el.evaluate(el => el.setAttribute('curve', 'linear'))
    await expect(chart.area('Germany')).toHaveAttribute('d', linear!)

    await chart.el.evaluate(el => el.setAttribute('curve', 'step'))
    await expect(chart.area('Germany')).not.toHaveAttribute('d', linear!)
    const step = await chart.area('Germany').getAttribute('d')
    await chart.el.evaluate(el => el.setAttribute('curve', 'basis'))
    await expect(chart.area('Germany')).not.toHaveAttribute('d', step!)

    await chart.el.evaluate(el => el.setAttribute('curve', 'wobbly'))
    await expect(chart.area('Germany')).toHaveAttribute('d', linear!)
    await expect.poll(() => count('curve')).toBeGreaterThan(0)
  })

  for (const data of ['{"broken"', '{}', '[{"series":[]}]']) {
    test(`renders an empty chart and logs for invalid data: ${data}`, async ({ page }) => {
      await page.mount(`<ds-area-chart aria-label="Population"></ds-area-chart>`)
      await enableChartLogger(page)
      const count = trackConsole(page)
      const chart = new DsAreaChart(page.locator('ds-area-chart'))

      await chart.el.evaluate((el, value) => el.setAttribute('data', value), data)

      await expect(chart.areas).toHaveCount(0)
      await expect.poll(() => count('data')).toBeGreaterThan(0)
    })
  }

  test('auto-scale fits the y axis to the data and keeps the areas inside the plot', async ({ page }) => {
    const data = [
      {
        name: 'A',
        series: [
          { name: 1, value: 1000 },
          { name: 2, value: 1010 },
          { name: 3, value: 1005 },
        ],
      },
    ]
    await page.mount(mount('auto-scale', data))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.yTickTexts.filter({ hasText: /^0$/ })).toHaveCount(0)
    const plot = (await chart.chart.boundingBox())!
    const area = await pathBox(chart, 'A')
    expect(area.y + area.height).toBeLessThanOrEqual(plot.y + plot.height)
  })
})

test.describe('legend and colors', () => {
  test('legend shows a round swatch per series, a title and sits right', async ({ page }) => {
    await page.mount(mount('legend legend-position="right" legend-title="Country"'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.legendItems).toHaveCount(3)
    await expect(chart.legendTitle).toHaveText('Country')
    await expect(chart.figure).toHaveClass(/is-legend-right/)
    await expect(chart.el.locator('.ds-area-chart__swatch-dot')).toHaveCount(3)
    await expect(chart.el.locator('.ds-area-chart__swatch-line, .ds-area-chart__swatch-marker')).toHaveCount(0)
    const box = (await chart.el.locator('.ds-area-chart__swatch-dot').first().boundingBox())!
    expect(box.width).toBeGreaterThan(8)
    expect(box.width).toBeCloseTo(box.height, 0)
  })

  test('the areas take the palette colors in order, scheme and custom-colors replace them', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    const fill = (name: string) => chart.area(name).evaluate(path => getComputedStyle(path).fill)
    const first = await fill('Germany')
    expect(await fill('France')).not.toBe(first)

    await chart.el.evaluate(el => {
      ;(el as any).scheme = { domain: ['#ff0000', '#00ff00', '#0000ff'] }
      ;(el as any).customColors = [{ name: 'Small', value: '#123456' }]
    })
    await expect.poll(() => fill('Germany')).toBe('rgb(255, 0, 0)')
    await expect.poll(() => fill('Small')).toBe('rgb(18, 52, 86)')
  })

  for (const schemeType of ['linear', 'quantile']) {
    test(`scheme-type ${schemeType} fills the area with the value gradient`, async ({ page }) => {
      await page.mount(mount(`scheme-type="${schemeType}" scheme='{"domain":["#ff0000","#0000ff"]}'`))
      const chart = new DsAreaChart(page.locator('ds-area-chart'))

      await expect(chart.valueGradientStops.first()).toBeAttached()
      await expect(chart.area('Germany')).toHaveAttribute('style', /url\(#/)
    })
  }
})

test.describe('highlight and events', () => {
  test('legend hover highlights its series and dims the others, with dsActivate and dsDeactivate', async ({ page }) => {
    await page.mount(mount('legend'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    const activate = await chart.el.spyOnEvent('dsActivate')
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')

    await chart.legendItem('France').hover()
    await expect(chart.seriesGroup('France')).toHaveClass(/is-active/)
    await expect(chart.seriesGroup('Germany')).toHaveClass(/is-inactive/)
    await expect(activate).toHaveReceivedEventDetail({ value: { name: 'France' }, entries: [{ name: 'France' }] })
    await expect.poll(() => chart.area('France').evaluate(path => Number(getComputedStyle(path).fillOpacity))).toBe(1)

    await page.mouse.move(0, 0)
    await expect.poll(() => deactivate.length).toBeGreaterThan(0)
    await expect(chart.seriesGroup('Germany')).not.toHaveClass(/is-inactive/)
  })

  test('active-entries highlights a series from outside', async ({ page }) => {
    await page.mount(mount(`active-entries='[{"name":"Small"}]'`))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.seriesGroup('Small')).toHaveClass(/is-active/)
    await expect(chart.seriesGroup('France')).toHaveClass(/is-inactive/)
  })

  test('a click on a point emits dsSelect with series, x value and value', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')

    await chart.clickPoint('France', 1)

    await expect(select).toHaveReceivedEventDetail({ source: 'point', series: 'France', name: 2011, value: 6200 })
  })

  test('a legend click emits dsSelect for the series', async ({ page }) => {
    await page.mount(mount('legend'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')

    await chart.legendItem('Germany').click()

    await expect(select).toHaveReceivedEventDetail({ source: 'legend', series: 'Germany' })
  })
})

test.describe('tooltip and hover', () => {
  test('hover over the plot shows the x value and every series value, a crosshair and hover markers', async ({
    page,
  }) => {
    await page.mount(mount())
    await english(page)
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await chart.hoverAt(0.5, 0.05)

    await expect(chart.tooltip).toBeVisible()
    await expect(chart.tooltip).toContainText('2011')
    await expect(chart.tooltip).toContainText(/Germany: 8.940/)
    await expect(chart.tooltip).toContainText(/France: 6.200/)
    await expect(chart.tooltip).toContainText('Small: 400')
    await expect(chart.crosshair).toHaveCount(1)
    await expect(chart.hoverMarkers).toHaveCount(3)
    await expect(chart.el.locator('.ds-area-chart__tooltip .ds-area-chart__swatch-dot')).toHaveCount(3)
  })

  test('the point of a small series under a larger area is reachable with the pointer', async ({ page }) => {
    await page.mount(mount())
    await english(page)
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    const activate = await chart.el.spyOnEvent('dsActivate')

    await chart.hoverPoint('Small', 1)

    await expect(chart.tooltip).toHaveText(/2011\s*Small: 400$/)
    await expect(activate).toHaveReceivedEventDetail({ value: { name: 'Small' }, entries: [{ name: 'Small' }] })
    await expect(chart.seriesGroup('Small')).toHaveClass(/is-active/)
  })

  test('markers="none" keeps the crosshair and draws no hover marker', async ({ page }) => {
    await page.mount(mount('markers="none"'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await chart.hoverAt(0.5)

    await expect(chart.crosshair).toHaveCount(1)
    await expect(chart.hoverMarkers).toHaveCount(0)
  })

  test('tooltip-disabled shows no tooltip and no crosshair, and still emits dsActivate', async ({ page }) => {
    await page.mount(mount('tooltip-disabled'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    const activate = await chart.el.spyOnEvent('dsActivate')

    await chart.hoverPoint('Germany', 1)

    await expect(chart.tooltip).toBeHidden()
    await expect(chart.crosshair).toHaveCount(0)
    await expect.poll(() => activate.length).toBeGreaterThan(0)
  })

  test('tooltipFormatting and seriesTooltipFormatting replace the content', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    await chart.el.evaluate(el => {
      ;(el as any).tooltipFormatting = (context: any) => `Point ${context.series} ${context.value}`
      ;(el as any).seriesTooltipFormatting = (context: any) => `Year ${context.name}: ${context.items.length}`
    })

    await chart.hoverAt(0.5, 0.02)
    await expect(chart.tooltip).toHaveText('Year 2011: 3')

    await chart.hoverPoint('Small', 1)
    await expect(chart.tooltip).toHaveText('Point Small 400')
  })
})

test.describe('reference lines', () => {
  test('reference lines and their labels are drawn above the areas', async ({ page }) => {
    await page.mount(mount(`reference-lines='[{"name":"Goal","value":5000}]'`))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.refLines).toHaveCount(1)
    await expect(chart.refLabels).toHaveText('Goal')
    const above = await chart.el.evaluate(el => {
      const root = el.shadowRoot!
      const series = root.querySelector('.ds-area-chart__series-group')!
      const ref = root.querySelector('.ds-area-chart__ref')!
      return !!(series.compareDocumentPosition(ref) & Node.DOCUMENT_POSITION_FOLLOWING)
    })
    expect(above).toBe(true)
  })

  test('show-ref-labels="false" hides the labels', async ({ page }) => {
    await page.mount(mount(`show-ref-labels="false" reference-lines='[{"name":"Goal","value":5000}]'`))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.refLines).toHaveCount(1)
    await expect(chart.refLabels).toHaveCount(0)
  })
})

test.describe('shared behavior', () => {
  test('keyboard: one tab stop, arrows move along and across series, Enter selects', async ({ page }) => {
    await page.mount(`<button id="before">before</button>${mount()}`)
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')

    await page.locator('#before').focus()
    await page.keyboard.press('Tab')
    await expect(chart.cell('Germany', 0)).toBeFocused()
    await expect(chart.focusRing).toHaveCount(1)

    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Germany', 1)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(chart.cell('France', 1)).toBeFocused()
    await expect(chart.tooltip).toBeVisible()

    await page.keyboard.press('Enter')
    await expect(select).toHaveReceivedEventDetail({ source: 'point', series: 'France', name: 2011, value: 6200 })

    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
  })

  test('timeline: the thumbs narrow the range and the reset button restores it', async ({ page }) => {
    await page.mount(mount('timeline'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.timelineAreas).toHaveCount(3)
    const d = (await chart.timelineAreas.first().getAttribute('d'))!
    expect(d).toMatch(/Z$/)
    await expect(chart.cells).toHaveCount(9)

    await chart.timelineHandle('start').focus()
    await page.keyboard.press('ArrowRight')
    await expect(chart.cells).toHaveCount(6)
    await expect(chart.resetZoom).toBeVisible()

    await chart.resetZoom.click()
    await expect(chart.cells).toHaveCount(9)
    await expect(chart.timelineHandle('start')).toBeFocused()
  })

  test('data table: the toggle opens one row per x value and one column per series', async ({ page }) => {
    await page.mount(mount())
    await english(page)
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await chart.tableToggle.click()

    await expect(chart.table).toBeVisible()
    await expect(chart.table.locator('tbody tr')).toHaveCount(3)
    await expect(chart.table.locator('thead th')).toHaveText(['X axis', 'Germany', 'France', 'Small'])
  })
})

test.describe('props changed at runtime', () => {
  const setProp = (chart: DsAreaChart, name: string, value: unknown) =>
    chart.el.evaluate((el, [prop, next]) => ((el as any)[prop as string] = next), [name, value] as const)

  const narrow = async (page: Page, chart: DsAreaChart) => {
    await chart.timelineHandle('start').focus()
    await page.keyboard.press('ArrowRight')
    await expect(chart.cells).toHaveCount(6)
    await expect(chart.resetZoom).toBeVisible()
  }

  test('timeline off and on again drops the narrowed range', async ({ page }) => {
    await page.mount(mount('timeline'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    await narrow(page, chart)

    await setProp(chart, 'timeline', false)
    await expect(chart.timeline).toHaveCount(0)
    await expect(chart.cells).toHaveCount(9)

    await setProp(chart, 'timeline', true)
    await expect(chart.timeline).toHaveCount(1)
    await expect(chart.resetZoom).toBeHidden()
    await expect(chart.cells).toHaveCount(9)
  })

  for (const [prop, value] of [
    ['xScaleMax', 2014],
    ['xScaleMin', 2009],
    ['roundDomains', true],
  ] as const) {
    test(`a new ${prop} resets the narrowed range`, async ({ page }) => {
      await page.mount(mount('timeline'))
      const chart = new DsAreaChart(page.locator('ds-area-chart'))
      await narrow(page, chart)

      await setProp(chart, prop, value)
      await expect(chart.resetZoom).toBeHidden()
      await expect(chart.cells).toHaveCount(9)
    })
  }

  test('x-scale-type ordinal removes the timeline and the narrowed range', async ({ page }) => {
    await page.mount(mount('timeline'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    await narrow(page, chart)

    await setProp(chart, 'xScaleType', 'ordinal')
    await expect(chart.timeline).toHaveCount(0)
    await expect(chart.cells).toHaveCount(9)
  })

  test('view resizes the chart', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    await expect.poll(async () => (await chart.chart.boundingBox())!.width).toBeCloseTo(600, 0)

    await setProp(chart, 'view', [400, 300])
    await expect.poll(async () => (await chart.chart.boundingBox())!.width).toBeCloseTo(400, 0)
  })

  test('legend and legendPosition show and move the legend', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    await expect(chart.legend).toHaveCount(0)

    await setProp(chart, 'legend', true)
    await expect(chart.legendItems).toHaveCount(3)
    await expect(chart.figure).not.toHaveClass(/is-legend-right/)

    await setProp(chart, 'legendPosition', 'right')
    await expect(chart.figure).toHaveClass(/is-legend-right/)
    const plot = (await chart.plot.boundingBox())!
    const legend = (await chart.legend.boundingBox())!
    expect(legend.x).toBeGreaterThanOrEqual(plot.x + plot.width - 1)
  })

  test('showDataTable opens and closes the data table', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    await expect(chart.table).toBeHidden()

    await setProp(chart, 'showDataTable', true)
    await expect(chart.table).toBeVisible()

    await setProp(chart, 'showDataTable', false)
    await expect(chart.table).toBeHidden()
  })

  test('xAxisTicks and yAxisTicks replace the ticks', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await setProp(chart, 'yAxisTicks', [0, 5000])
    await expect(chart.yTickTexts).toHaveCount(2)

    await setProp(chart, 'xAxisTicks', [2010, 2012])
    await expect(chart.xTickTexts).toHaveCount(2)
  })

  test('referenceLines adds and removes the lines', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    await expect(chart.refLines).toHaveCount(0)

    await setProp(chart, 'referenceLines', [{ name: 'Goal', value: 5000 }])
    await expect(chart.refLines).toHaveCount(1)
    await expect(chart.refLabels).toHaveText('Goal')

    await setProp(chart, 'referenceLines', [])
    await expect(chart.refLines).toHaveCount(0)
  })

  test('activeEntries highlights and releases a series', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await setProp(chart, 'activeEntries', [{ name: 'Small' }])
    await expect(chart.seriesGroup('Small')).toHaveClass(/is-active/)
    await expect(chart.seriesGroup('France')).toHaveClass(/is-inactive/)

    await setProp(chart, 'activeEntries', [])
    await expect(chart.seriesGroup('Small')).not.toHaveClass(/is-active/)
    await expect(chart.seriesGroup('France')).not.toHaveClass(/is-inactive/)
  })
})

test.describe('accessible name and summary', () => {
  test('the summary says it is an area chart and names the range', async ({ page }) => {
    await page.mount(mount())
    await english(page)
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.summary).toHaveText(/^Area chart with 3 series\. X axis from 2010 to 2012\./)
  })

  test('a chart without a name falls back to "Area chart" and warns once', async ({ page }) => {
    const count = trackConsole(page)
    await page.mount(`<ds-area-chart data='${JSON.stringify(COUNTRIES)}'></ds-area-chart>`)
    await english(page)
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.figure).toHaveAttribute('aria-label', 'Area chart')
    await expect.poll(() => count('ds-area-chart')).toBe(1)
  })

  test('heading names the figure and renders the subheading', async ({ page }) => {
    await page.mount(
      `<ds-area-chart heading="Population" subheading="2010 to 2012" data='${JSON.stringify(COUNTRIES)}'></ds-area-chart>`,
    )
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.heading).toHaveText('Population')
    await expect(chart.subheading).toHaveText('2010 to 2012')
    await expect(chart.figure).toHaveAttribute('aria-labelledby', /heading$/)
  })
})

test.describe('size', () => {
  test('fills its container and re-measures on resize', async ({ page }) => {
    await page.mount(
      `<div id="box" style="width: 800px"><ds-area-chart aria-label="Population" animations="false" data='${JSON.stringify(COUNTRIES)}'></ds-area-chart></div>`,
    )
    const chart = new DsAreaChart(page.locator('ds-area-chart'))
    await expect.poll(async () => (await chart.chart.boundingBox())!.width).toBeCloseTo(800, 0)

    await page.locator('#box').evaluate(el => (el.style.width = '320px'))
    await expect.poll(async () => (await chart.chart.boundingBox())!.width).toBeCloseTo(320, 0)
  })

  test('a right legend stays inside a 320px container', async ({ page }) => {
    await page.mount(
      `<div style="width: 320px"><ds-area-chart aria-label="Population" legend legend-position="right" legend-title="Country" animations="false" data='${JSON.stringify(COUNTRIES)}'></ds-area-chart></div>`,
    )
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    const host = (await chart.el.boundingBox())!
    const legend = (await chart.legend.boundingBox())!
    expect(legend.x + legend.width).toBeLessThanOrEqual(host.x + host.width + 1)
  })
})
