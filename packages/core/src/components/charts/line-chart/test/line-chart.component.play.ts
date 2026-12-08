import type { Locator, Page } from '@playwright/test'
import { DsLineChart, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

const settle = (page: Page) =>
  page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))

const RESULTS = [
  {
    name: 'Revenue',
    series: [
      { name: 1, value: 10 },
      { name: 2, value: 30 },
      { name: 3, value: 20 },
    ],
  },
]

test.describe('renders', () => {
  test('renders with defaults', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })

    await page.mount(`<ds-line-chart></ds-line-chart>`)
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.chart).toBeVisible()
    await expect(chart.legend).toHaveCount(0)
    expect(errors).toEqual([])
  })
})

const TWO_SERIES = [
  {
    name: 'Revenue',
    series: [
      { name: 1, value: 10 },
      { name: 2, value: 30 },
      { name: 3, value: 20 },
    ],
  },
  {
    name: 'Costs',
    series: [
      { name: 1, value: 5 },
      { name: 2, value: 12 },
      { name: 3, value: 18 },
    ],
  },
]

const mountTwoSeries = (attributes: string, style = '') =>
  `<ds-line-chart view="[600,400]" ${attributes} style="${style}" data='${JSON.stringify(TWO_SERIES)}'></ds-line-chart>`

const mountSized = (attributes: string, width: string, height = '400px') =>
  `<div id="box" style="width: ${width}"><ds-line-chart ${attributes} style="--line-chart-height: ${height}" data='${JSON.stringify(TWO_SERIES)}'></ds-line-chart></div>`

test.describe('legend', () => {
  test('legend renders one button per series with its title', async ({ page }) => {
    await page.mount(mountTwoSeries('legend legend-title="Series"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.legendItems).toHaveCount(2)
    await expect(chart.legendItem('Revenue')).toHaveText('Revenue')
    await expect(chart.legendItem('Costs')).toHaveText('Costs')
    await expect(chart.legendTitle).toHaveText('Series')
  })

  test('without legendTitle there is no visible title, the list is named from the language config', async ({
    page,
  }) => {
    await page.mount(mountTwoSeries('legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.legendItems).toHaveCount(2)
    await expect(chart.legendTitle).toHaveCount(0)
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.language = 'en'
    })
    await expect(chart.legendList).toHaveAttribute('aria-label', 'Legend')
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.language = 'de'
    })
    await expect(chart.legendList).toHaveAttribute('aria-label', 'Legende')
  })

  test('the legend sits below the plot by default, left-aligned with one entry per line', async ({ page }) => {
    await page.mount(mountSized('legend', '800px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.legendItems).toHaveCount(2)
    const plotBox = (await chart.plot.boundingBox())!
    const legendBox = (await chart.legend.boundingBox())!
    expect(legendBox.y).toBeGreaterThanOrEqual(plotBox.y + plotBox.height - 1)
    expect(Math.abs(legendBox.x - plotBox.x)).toBeLessThanOrEqual(1)
    const first = (await chart.legendItems.nth(0).boundingBox())!
    const second = (await chart.legendItems.nth(1).boundingBox())!
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height - 1)
    expect(Math.abs(second.x - first.x)).toBeLessThanOrEqual(1)
  })

  test('legend rows are packed at the 24 px target height and the swatch is centred on the text', async ({ page }) => {
    await page.mount(mountTwoSeries('legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const first = (await chart.legendItems.nth(0).boundingBox())!
    const second = (await chart.legendItems.nth(1).boundingBox())!
    expect(first.height).toBe(24)
    expect(second.y - first.y).toBeCloseTo(24, 0)
    const swatch = (await chart.legendItems.nth(0).locator('svg').boundingBox())!
    const text = (await chart.legendItems.nth(0).locator('span').boundingBox())!
    expect(Math.abs(swatch.y + swatch.height / 2 - (text.y + text.height / 2))).toBeLessThanOrEqual(1)
  })

  test('legend is hidden by default', async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.chart).toBeVisible()
    await expect(chart.legend).toHaveCount(0)
  })

  test('legendPosition right sits beside the plot, below sits under it', async ({ page }) => {
    await page.mount(mountSized('legend legend-position="right"', '800px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    const plotBox = (await chart.plot.boundingBox())!
    const rightBox = (await chart.legend.boundingBox())!
    expect(rightBox.x).toBeGreaterThanOrEqual(plotBox.x + plotBox.width - 1)

    await chart.el.evaluate((el: HTMLDsLineChartElement) => el.setAttribute('legend-position', 'below'))
    await expect.poll(async () => (await chart.legend.boundingBox())!.y).toBeGreaterThanOrEqual(plotBox.y + 1)
    const belowBox = (await chart.legend.boundingBox())!
    const belowPlot = (await chart.plot.boundingBox())!
    expect(belowBox.y).toBeGreaterThanOrEqual(belowPlot.y + belowPlot.height - 1)
  })

  test('legend moves below when the host is narrower than 30rem', async ({ page }) => {
    await page.mount(mountSized('legend legend-position="right"', '400px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    const plotBox = (await chart.plot.boundingBox())!
    const legendBox = (await chart.legend.boundingBox())!
    expect(legendBox.y).toBeGreaterThanOrEqual(plotBox.y + plotBox.height - 1)
  })
})

test.describe('legend events', () => {
  test('hover emits dsActivate, leave emits dsDeactivate, others become inactive', async ({ page }) => {
    await page.mount(mountTwoSeries('legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const activate = await chart.el.spyOnEvent('dsActivate')
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')

    await chart.legendItem('Revenue').hover()

    expect(activate).toHaveReceivedEventTimes(1)
    expect(activate).toHaveReceivedEventDetail({ value: { name: 'Revenue' }, entries: [{ name: 'Revenue' }] })
    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-inactive/)
    await expect(chart.seriesGroup('Revenue')).not.toHaveClass(/is-inactive/)

    await page.mouse.move(0, 0)

    expect(deactivate).toHaveReceivedEventTimes(1)
    expect(deactivate).toHaveReceivedEventDetail({ value: { name: 'Revenue' }, entries: [] })
    await expect(chart.seriesGroup('Costs')).not.toHaveClass(/is-inactive/)
  })

  test('keyboard focus activates the series, blur deactivates it', async ({ page }) => {
    await page.mount(mountTwoSeries('legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const activate = await chart.el.spyOnEvent('dsActivate')
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')

    await chart.legendItem('Costs').focus()
    expect(activate).toHaveReceivedEventTimes(1)
    expect(activate).toHaveReceivedEventDetail({ value: { name: 'Costs' }, entries: [{ name: 'Costs' }] })

    await chart.legendItem('Costs').blur()
    expect(deactivate).toHaveReceivedEventTimes(1)
  })

  test('click emits dsSelect with the series', async ({ page }) => {
    await page.mount(mountTwoSeries('legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')

    await chart.legendItem('Costs').click()

    expect(select).toHaveReceivedEventTimes(1)
    expect(select).toHaveReceivedEventDetail({ source: 'legend', series: 'Costs' })
  })
})

test.describe('series tooltip', () => {
  test('pointer move shows the crosshair and every series at the nearest x', async ({ page }) => {
    await page.mount(mountTwoSeries('x-axis y-axis'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.language = 'en'
    })

    await chart.hoverAt(0.5, 0.1)

    await expect(chart.tooltip).toBeVisible()
    await expect(chart.crosshair).toHaveCount(1)
    await expect(chart.tooltip).toContainText('Revenue')
    await expect(chart.tooltip).toContainText('30')
    await expect(chart.tooltip).toContainText('Costs')
    await expect(chart.tooltip).toContainText('12')
    await expect(chart.hoverMarkers).toHaveCount(2)
  })

  test('the tooltip hides when the pointer leaves the chart', async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await chart.hoverAt(0.5, 0.1)
    await expect(chart.tooltip).toBeVisible()

    await page.mouse.move(0, 0)
    await expect(chart.tooltip).toBeHidden()
    await expect(chart.crosshair).toHaveCount(0)
  })

  test('tooltipDisabled shows no tooltip', async ({ page }) => {
    await page.mount(mountTwoSeries('tooltip-disabled'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await chart.hoverAt(0.5, 0.1)
    await settle(page)

    await expect(chart.tooltip).toBeHidden()
    await expect(chart.crosshair).toHaveCount(0)
  })
})

test.describe('point tooltip', () => {
  test('hovering a marker shows the point tooltip of that series only', async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await chart.hoverPoint('Revenue', 1)

    await expect(chart.tooltip).toBeVisible()
    await expect(chart.tooltip).toContainText('Revenue')
    await expect(chart.tooltip).toContainText('30')
    await expect(chart.tooltip).not.toContainText('Costs')
  })

  test('clicking a marker emits dsSelect with the point', async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')

    await chart.clickPoint('Revenue', 1)

    expect(select).toHaveReceivedEventTimes(1)
    expect(select).toHaveReceivedEventDetail({ source: 'point', series: 'Revenue', name: 2, value: 30 })
  })

  test('tooltipFormatting replaces the point content and renders as text', async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.tooltipFormatting = ctx => `<b>${ctx.series}</b>\n${ctx.formattedValue}`
    })

    await chart.hoverPoint('Revenue', 1)

    await expect(chart.tooltip).toContainText('<b>Revenue</b>')
    await expect(chart.tooltip).toContainText('30')
    await expect(chart.tooltip.locator('b')).toHaveCount(0)
    await expect(chart.tooltip.locator('br')).toHaveCount(1)
  })

  test('seriesTooltipFormatting replaces the series content and renders as text', async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.seriesTooltipFormatting = ctx => `<i>${ctx.items.length}</i> series at ${ctx.formattedName}`
    })

    await chart.hoverAt(0.5, 0.7)

    await expect(chart.tooltip).toContainText('<i>2</i> series at 2')
    await expect(chart.tooltip.locator('i')).toHaveCount(0)
  })
})

test.describe('sizing', () => {
  test('without view the svg follows the container width', async ({ page }) => {
    await page.mount(mountSized('', '800px', '300px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.chart).toHaveAttribute('viewBox', '0 0 800 300')

    await page.locator('#box').evaluate(box => (box.style.width = '500px'))
    await expect(chart.chart).toHaveAttribute('viewBox', '0 0 500 300')
  })

  test('with view the size stays fixed', async ({ page }) => {
    await page.mount(`<div id="box" style="width: 900px">${mountTwoSeries('')}</div>`)
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.chart).toHaveAttribute('viewBox', '0 0 600 400')
    const box = (await chart.plot.boundingBox())!
    expect(Math.round(box.width)).toBe(600)
    expect(Math.round(box.height)).toBe(400)

    await page.locator('#box').evaluate(element => (element.style.width = '500px'))
    await settle(page)
    await expect(chart.chart).toHaveAttribute('viewBox', '0 0 600 400')
    expect(Math.round((await chart.plot.boundingBox())!.width)).toBe(600)
  })

  test('height follows --line-chart-height', async ({ page }) => {
    await page.mount(mountSized('', '700px', '250px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.chart).toHaveAttribute('viewBox', '0 0 700 250')

    await chart.el.evaluate(el => el.style.setProperty('--line-chart-height', '320px'))
    await expect(chart.chart).toHaveAttribute('viewBox', '0 0 700 320')
  })
})

const ORDINAL_RESULTS = [
  {
    name: 'Revenue',
    series: [
      { name: 'Jan', value: 10 },
      { name: 'Feb', value: 30 },
      { name: 'Mar', value: 20 },
    ],
  },
]

test.describe('timeline', () => {
  test('is absent for an ordinal x scale', async ({ page }) => {
    await page.mount(
      `<ds-line-chart view="[600,400]" timeline data='${JSON.stringify(ORDINAL_RESULTS)}'></ds-line-chart>`,
    )
    const ordinal = new DsLineChart(page.locator('ds-line-chart'))
    await expect(ordinal.chart).toBeVisible()
    await expect(ordinal.timeline).toHaveCount(0)
  })

  test('timeline height follows --line-chart-timeline-height', async ({ page }) => {
    await page.mount(
      `<ds-line-chart timeline style="--line-chart-height: 400px; --line-chart-timeline-height: 96px" data='${JSON.stringify(TWO_SERIES)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const track = chart.el.locator('.ds-line-chart__timeline-track')
    await expect(track).toHaveCount(1)
    await expect.poll(async () => (await track.boundingBox())!.height).toBeGreaterThan(95)
  })

  test('is present for a linear x scale with a handle at each end', async ({ page }) => {
    await page.mount(mountTwoSeries('timeline'))
    const linear = new DsLineChart(page.locator('ds-line-chart'))
    await expect(linear.timeline).toHaveCount(1)
    await expect(linear.timelineHandle('start')).toHaveCount(1)
    await expect(linear.timelineHandle('end')).toHaveCount(1)
  })

  test('dragging the start handle narrows the x domain and new results reset it', async ({ page }) => {
    await page.mount(mountTwoSeries('timeline'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.markers('Revenue')).toHaveCount(3)
    await chart.dragTimelineHandle('start', 0.4)

    await expect(chart.markers('Revenue')).toHaveCount(2)
    await expect(chart.resetZoom).toBeVisible()

    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.data = [
        {
          name: 'Revenue',
          series: [
            { name: 1, value: 1 },
            { name: 2, value: 2 },
            { name: 3, value: 3 },
          ],
        },
      ]
    })

    await expect(chart.markers('Revenue')).toHaveCount(3)
    await expect(chart.resetZoom).toHaveCount(0)
  })
})

test.describe('touch', () => {
  test('tap on the plot shows the series tooltip, tap outside hides it', { tag: '@touch' }, async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await chart.tapAt(0.5, 0.7)

    await expect(chart.tooltip).toBeVisible()
    await expect(chart.tooltip).toContainText('Revenue')
    await expect(chart.tooltip).toContainText('Costs')

    await page.touchscreen.tap(10, 700)
    await expect(chart.tooltip).toBeHidden()
  })

  test(
    'tap on a legend entry activates the series and selects it, tap elsewhere deactivates',
    { tag: '@touch' },
    async ({ page }) => {
      await page.mount(mountTwoSeries('legend'))
      const chart = new DsLineChart(page.locator('ds-line-chart'))
      const activate = await chart.el.spyOnEvent('dsActivate')
      const deactivate = await chart.el.spyOnEvent('dsDeactivate')
      const select = await chart.el.spyOnEvent('dsSelect')

      await chart.legendItem('Revenue').tap()

      expect(activate).toHaveReceivedEventDetail({ value: { name: 'Revenue' }, entries: [{ name: 'Revenue' }] })
      expect(select).toHaveReceivedEventDetail({ source: 'legend', series: 'Revenue' })
      await expect(chart.seriesGroup('Costs')).toHaveClass(/is-inactive/)

      await page.touchscreen.tap(10, 700)
      await expect.poll(() => deactivate.length).toBeGreaterThan(0)
      await expect(chart.seriesGroup('Costs')).not.toHaveClass(/is-inactive/)
    },
  )

  test('tap on the timeline track moves the nearer edge', { tag: '@touch' }, async ({ page }) => {
    await page.mount(mountSized('timeline', '100%', '320px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.markers('Revenue')).toHaveCount(3)
    await chart.tapTimelineAt(0.9)

    await expect(chart.markers('Revenue')).toHaveCount(2)
    await expect(chart.timelineHandle('end')).toHaveAttribute('aria-valuenow', /^2\.8/)
  })

  test('the reset button restores the full domain after a zoom', { tag: '@touch' }, async ({ page }) => {
    await page.mount(mountSized('timeline', '100%', '320px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await chart.tapTimelineAt(0.9)
    await expect(chart.markers('Revenue')).toHaveCount(2)

    await chart.resetZoom.tap()

    await expect(chart.markers('Revenue')).toHaveCount(3)
    await expect(chart.resetZoom).toHaveCount(0)
  })
})

test.describe('motion', () => {
  test('animations adds the reveal class by default', async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.el).toHaveClass(/is-animated/)
  })

  test('animations=false does not add the reveal class', async ({ page }) => {
    await page.mount(mountTwoSeries('animations="false"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.chart).toBeVisible()
    await expect(chart.el).not.toHaveClass(/is-animated/)
  })

  test('reduced motion does not add the reveal class', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.chart).toBeVisible()
    await expect(chart.el).not.toHaveClass(/is-animated/)
  })
})

const REF_LINES = `reference-lines='[{"name":"Target","value":25},{"name":"Limit","value":100}]'`

test.describe('reference lines', () => {
  test('showRefLines draws one line per entry and keeps them inside the plot', async ({ page }) => {
    await page.mount(mountTwoSeries(`show-ref-lines ${REF_LINES}`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.refLines).toHaveCount(2)
    const ys = await chart.refLines.evaluateAll(lines => lines.map(line => Number(line.getAttribute('y1'))))
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0)
  })

  test('showRefLabels controls the labels', async ({ page }) => {
    await page.mount(mountTwoSeries(`show-ref-lines ${REF_LINES}`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.refLabels).toHaveCount(2)
    await expect(chart.refLabels.first()).toContainText('Target')

    await chart.el.evaluate((el: HTMLDsLineChartElement) => el.setAttribute('show-ref-labels', 'false'))
    await expect(chart.refLabels).toHaveCount(0)
    await expect(chart.refLines).toHaveCount(2)
  })

  test('no reference lines without showRefLines', async ({ page }) => {
    await page.mount(mountTwoSeries(REF_LINES))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.chart).toBeVisible()
    await expect(chart.refLines).toHaveCount(0)
  })
})

const RANGE_RESULTS = [
  {
    name: 'Temp',
    series: [
      { name: 1, value: 10, min: 5, max: 15 },
      { name: 2, value: 20, min: 12, max: 28 },
    ],
  },
  {
    name: 'Plain',
    series: [
      { name: 1, value: 8 },
      { name: 2, value: 9 },
    ],
  },
]

test.describe('range band', () => {
  test('only series whose points carry min and max get a band', async ({ page }) => {
    await page.mount(`<ds-line-chart view="[600,400]" data='${JSON.stringify(RANGE_RESULTS)}'></ds-line-chart>`)
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.rangeBands).toHaveCount(1)
    await expect(chart.rangeBand('Temp')).toHaveCount(1)
    await expect(chart.rangeBand('Plain')).toHaveCount(0)
  })

  test('rangeFillOpacity sets the band opacity', async ({ page }) => {
    await page.mount(
      `<ds-line-chart view="[600,400]" range-fill-opacity="0.6" data='${JSON.stringify(RANGE_RESULTS)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.rangeBand('Temp')).toHaveCSS('fill-opacity', '0.6')
  })
})

test.describe('activeEntries', () => {
  test('setting the prop highlights that series', async ({ page }) => {
    await page.mount(mountTwoSeries(`active-entries='[{"name":"Costs"}]'`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-active/)
    await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-inactive/)
  })

  test('a later prop change replaces the internal hover state', async ({ page }) => {
    await page.mount(mountTwoSeries('legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))

    await chart.legendItem('Revenue').hover()
    await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-active/)

    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.activeEntries = [{ name: 'Costs' }]
    })

    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-active/)
    await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-inactive/)
  })
})

test.describe('data', () => {
  test('data as JSON attribute equals property', async ({ page }) => {
    await page.mount(`
      <ds-line-chart id="attribute" view="[600,400]" data='${JSON.stringify(RESULTS)}'></ds-line-chart>
      <ds-line-chart id="property" view="[600,400]"></ds-line-chart>
    `)
    await page.locator('#property').evaluate((el: HTMLDsLineChartElement, results) => {
      el.data = results
    }, RESULTS)

    const fromAttribute = new DsLineChart(page.locator('#attribute'))
    const fromProperty = new DsLineChart(page.locator('#property'))

    await expect(fromAttribute.seriesPath('Revenue')).toHaveCount(1)
    await expect(fromProperty.seriesPath('Revenue')).toHaveCount(1)
    const attributePath = await fromAttribute.seriesPath('Revenue').evaluate(el => el.getAttribute('d'))
    expect(attributePath).toBeTruthy()
    await expect(fromProperty.seriesPath('Revenue')).toHaveAttribute('d', attributePath!)
  })

  test('invalid JSON logs and renders empty', async ({ page }) => {
    const logs: string[] = []
    page.on('console', message => logs.push(message.text()))

    await page.mount(`<ds-line-chart view="[600,400]"></ds-line-chart>`)
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.logger = {
        components: ['line-chart'],
        custom: true,
        lifecycle: false,
        render: false,
        event: false,
      }
    })
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.data = 'not json'
    })

    await expect(chart.chart).toBeVisible()
    await expect(chart.seriesPaths).toHaveCount(0)
    await expect.poll(() => logs.some(entry => entry.includes('[line-chart]') && entry.includes('data'))).toBe(true)
  })
})

const WIDE_RESULTS = [
  {
    name: 'Revenue',
    series: [
      { name: 'January of the year', value: 12 },
      { name: 'February of the year', value: 48 },
      { name: 'March of the year', value: 30 },
      { name: 'April of the year', value: 36 },
      { name: 'May of the year', value: 21 },
      { name: 'June of the year', value: 40 },
    ],
  },
]

const texts = (locator: Locator) =>
  locator.evaluateAll(nodes => nodes.map(node => (node.textContent ?? '').replace(/\s+/g, ' ').trim()))

const setAttr = (chart: DsLineChart, name: string, value = '') =>
  chart.el.evaluate((el: HTMLDsLineChartElement, [n, v]) => el.setAttribute(n, v), [name, value])

test.describe('axes', () => {
  test('no axes by default, xAxis and yAxis draw ticks', async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.chart).toBeVisible()
    await expect(chart.xAxisGroup).toHaveCount(0)
    await expect(chart.yAxisGroup).toHaveCount(0)

    await setAttr(chart, 'x-axis')
    await expect(chart.xAxisGroup).toHaveCount(1)
    await expect(chart.yAxisGroup).toHaveCount(0)
    await setAttr(chart, 'y-axis')
    await expect(chart.yAxisGroup).toHaveCount(1)
    expect(await chart.xTickTexts.count()).toBeGreaterThan(1)
    expect(await chart.yTickTexts.count()).toBeGreaterThan(1)
  })

  test('showGridLines draws grid lines by default and false removes them', async ({ page }) => {
    await page.mount(mountTwoSeries('x-axis y-axis'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    expect(await chart.gridLines.count()).toBeGreaterThan(0)

    await setAttr(chart, 'show-grid-lines', 'false')
    await expect(chart.gridLines).toHaveCount(0)
    expect(await chart.yTickTexts.count()).toBeGreaterThan(1)
  })

  test('grid lines are horizontal only, one per y tick', async ({ page }) => {
    await page.mount(mountTwoSeries('x-axis y-axis'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.yTickTexts.first()).toBeVisible()
    const yTicks = await chart.yTickTexts.count()
    await expect(chart.gridLines).toHaveCount(yTicks)
    await expect(chart.yAxisGroup.locator('.ds-line-chart__grid-line')).toHaveCount(yTicks)
    await expect(chart.xAxisGroup.locator('.ds-line-chart__grid-line')).toHaveCount(0)
  })

  test('axis labels need the show flag and a text', async ({ page }) => {
    await page.mount(mountTwoSeries('x-axis y-axis x-axis-label="Month" y-axis-label="CHF"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.chart).toBeVisible()
    await expect(chart.axisLabels).toHaveCount(0)

    await setAttr(chart, 'show-x-axis-label')
    await expect(chart.axisLabels).toHaveCount(1)
    await expect(chart.axisLabels).toHaveText('Month')

    await setAttr(chart, 'show-y-axis-label')
    await expect(chart.axisLabels).toHaveCount(2)
    expect((await texts(chart.axisLabels)).sort()).toEqual(['CHF', 'Month'])
  })

  test('an axis label without its axis is not drawn', async ({ page }) => {
    await page.mount(mountTwoSeries('show-x-axis-label x-axis-label="Month"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.chart).toBeVisible()
    await expect(chart.axisLabels).toHaveCount(0)
  })

  test('a long axis label is trimmed to the plot instead of overflowing', async ({ page }) => {
    const label = 'Kfz-Haftpflichtversicherungsbeitragsrückerstattung nach Vertragsjahr und Region und Kanton'
    await page.mount(
      `<ds-line-chart view="[300,300]" x-axis y-axis show-x-axis-label show-y-axis-label x-axis-label="${label}" y-axis-label="${label}" data='${JSON.stringify(TWO_SERIES)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.axisLabels).toHaveCount(2)
    for (const text of await texts(chart.axisLabels)) expect(text.endsWith('…')).toBe(true)
    for (const box of await chart.axisLabels.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().toJSON()))) {
      const host = (await chart.el.boundingBox())!
      expect(box.left).toBeGreaterThanOrEqual(host.x - 1)
      expect(box.right).toBeLessThanOrEqual(host.x + host.width + 1)
      expect(box.top).toBeGreaterThanOrEqual(host.y - 1)
    }
  })

  test('the y domain includes zero unless autoScale is set', async ({ page }) => {
    await page.mount(mountTwoSeries('y-axis'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect.poll(() => texts(chart.yTickTexts)).toContain('0')

    await setAttr(chart, 'auto-scale')
    await expect.poll(() => texts(chart.yTickTexts)).not.toContain('0')
  })

  test('yScaleMin and yScaleMax bound the y axis', async ({ page }) => {
    await page.mount(mountTwoSeries('y-axis y-scale-min="-20" y-scale-max="100"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const numbers = (await texts(chart.yTickTexts)).map(label => Number(label.replace('−', '-').replace(/[’']/g, '')))
    expect(Math.min(...numbers)).toBe(-20)
    expect(Math.max(...numbers)).toBe(100)
  })

  test('roundDomains is on by default and can be turned off', async ({ page }) => {
    const odd = [
      {
        name: 'A',
        series: [
          { name: 1, value: 3 },
          { name: 2, value: 97 },
        ],
      },
    ]
    await page.mount(`<ds-line-chart view="[600,400]" y-axis auto-scale data='${JSON.stringify(odd)}'></ds-line-chart>`)
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    expect((await texts(chart.yTickTexts)).map(Number)).toContain(100)

    await setAttr(chart, 'round-domains', 'false')
    await expect.poll(async () => (await texts(chart.yTickTexts)).map(Number)).not.toContain(100)
  })

  test('roundDomains rounds only the y axis by default, both with true', async ({ page }) => {
    const years = [
      {
        name: 'A',
        series: Array.from({ length: 12 }, (_, i) => ({ name: 2010 + i, value: 10 + i })),
      },
    ]
    const lastX = async (chart: DsLineChart) => {
      const ticks = (await texts(chart.xTickTexts)).map(label => Number(label.replace(/[’']/g, '')))
      return ticks[ticks.length - 1]
    }
    for (const width of ['320px', '1200px']) {
      await page.mount(
        `<div style="width: ${width}"><ds-line-chart x-axis y-axis data='${JSON.stringify(years)}'></ds-line-chart></div>`,
      )
      const chart = new DsLineChart(page.locator('ds-line-chart'))
      await expect.poll(() => lastX(chart)).toBeLessThanOrEqual(2021)
      expect((await texts(chart.xTickTexts)).map(label => Number(label.replace(/[’']/g, '')))).toContain(2010)
    }

    await setAttr(new DsLineChart(page.locator('ds-line-chart')), 'round-domains', 'true')
    await expect.poll(() => lastX(new DsLineChart(page.locator('ds-line-chart')))).toBeGreaterThan(2021)
  })

  test('xScaleMin and xScaleMax bound the x axis', async ({ page }) => {
    await page.mount(mountTwoSeries('x-axis x-scale-min="0" x-scale-max="6"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const numbers = (await texts(chart.xTickTexts)).map(Number)
    expect(Math.min(...numbers)).toBe(0)
    expect(Math.max(...numbers)).toBe(6)
  })

  test('tick formatters replace the labels', async ({ page }) => {
    await page.mount(mountTwoSeries('x-axis y-axis'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.xAxisTickFormatting = value => `x${value}`
      el.yAxisTickFormatting = value => `${value} CHF`
    })
    await expect.poll(async () => (await texts(chart.xTickTexts)).every(label => /^x\d/.test(label))).toBe(true)
    await expect.poll(async () => (await texts(chart.yTickTexts)).every(label => /CHF$/.test(label))).toBe(true)
  })

  test('xAxisTicks and yAxisTicks set the ticks, as JSON or list', async ({ page }) => {
    await page.mount(mountTwoSeries(`x-axis y-axis x-axis-ticks="[1,3]" y-axis-ticks="[0,15,30]"`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect.poll(() => texts(chart.xTickTexts)).toEqual(['1', '3'])
    await expect.poll(() => texts(chart.yTickTexts)).toEqual(['0', '15', '30'])

    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.xAxisTicks = [2]
      el.yAxisTicks = [10, 20]
    })
    await expect.poll(() => texts(chart.xTickTexts)).toEqual(['2'])
    await expect.poll(() => texts(chart.yTickTexts)).toEqual(['10', '20'])
  })

  test('trimXAxisTicks shortens labels to maxXAxisTickLength', async ({ page }) => {
    await page.mount(
      `<ds-line-chart view="[900,400]" x-axis max-x-axis-tick-length="10" data='${JSON.stringify(WIDE_RESULTS)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const trimmed = await texts(chart.xTickTexts)
    expect(trimmed.length).toBeGreaterThan(0)
    expect(trimmed.every(label => label.length <= 10)).toBe(true)
    expect(trimmed.some(label => label.endsWith('…'))).toBe(true)

    await setAttr(chart, 'trim-x-axis-ticks', 'false')
    await expect.poll(async () => (await texts(chart.xTickTexts)).some(label => label.length > 10)).toBe(true)
  })

  test('trimYAxisTicks shortens y labels to maxYAxisTickLength', async ({ page }) => {
    await page.mount(mountTwoSeries('y-axis max-y-axis-tick-length="4"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.yAxisTickFormatting = value => `${value} francs`
    })
    await expect.poll(async () => (await texts(chart.yTickTexts)).every(label => label.length <= 4)).toBe(true)

    await setAttr(chart, 'trim-y-axis-ticks', 'false')
    await expect.poll(async () => (await texts(chart.yTickTexts)).some(label => label.length > 4)).toBe(true)
  })

  test('overlapping x labels rotate unless rotateXAxisTicks is false', async ({ page }) => {
    await page.mount(
      `<ds-line-chart view="[300,400]" x-axis trim-x-axis-ticks="false" data='${JSON.stringify(WIDE_RESULTS)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.xTickTexts.first()).toHaveAttribute('transform', /rotate\(-30\)/)

    await setAttr(chart, 'rotate-x-axis-ticks', 'false')
    await expect(chart.xTickTexts.first()).not.toHaveAttribute('transform', /rotate/)
  })

  test('wrapTicks wraps overlapping x labels onto two lines', async ({ page }) => {
    await page.mount(
      `<ds-line-chart view="[300,400]" x-axis wrap-ticks trim-x-axis-ticks="false" data='${JSON.stringify(WIDE_RESULTS)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.xTickTexts.first().locator('tspan')).toHaveCount(2)
    await expect(chart.xTickTexts.first()).not.toHaveAttribute('transform', /rotate/)
  })
})

const english = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    ;(window as any).DesignSystem.config.language = 'en'
  })

test.describe('accessible name and summary', () => {
  test('the figure takes its name from aria-label on the host', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Revenue and costs"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.figure).toHaveAttribute('aria-label', 'Revenue and costs')
  })

  test('the figure resolves aria-labelledby on the host to the text of the element', async ({ page }) => {
    await page.mount(`<h2 id="t">Quarterly figures</h2>${mountTwoSeries('aria-labelledby="t"')}`)
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.figure).toHaveAttribute('aria-label', 'Quarterly figures')
  })

  test('without a name the figure falls back to "Line chart" and warns once', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', message => {
      if (message.type() === 'warning') warnings.push(message.text())
    })
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.figure).toHaveAttribute('aria-label', 'Line chart')
    await chart.el.evaluate((el: HTMLDsLineChartElement) => el.setAttribute('x-axis', ''))
    expect(warnings.filter(text => text.includes('[ds-line-chart]') && text.includes('accessible name'))).toHaveLength(
      1,
    )
  })

  test('heading and subheading render above the chart, the heading is bold', async ({ page }) => {
    await page.mount(mountSized('heading="Revenue" subheading="2020 to 2024"', '800px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.heading).toHaveText('Revenue')
    await expect(chart.subheading).toHaveText('2020 to 2024')
    expect(await chart.heading.evaluate(el => el.tagName)).toBe('H2')
    expect(Number(await chart.heading.evaluate(el => getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(600)
    const headingBox = (await chart.heading.boundingBox())!
    const subBox = (await chart.subheading.boundingBox())!
    const plotBox = (await chart.plot.boundingBox())!
    expect(subBox.y).toBeGreaterThanOrEqual(headingBox.y + headingBox.height - 1)
    expect(plotBox.y).toBeGreaterThanOrEqual(subBox.y + subBox.height - 1)
  })

  test('headingLevel changes the heading element', async ({ page }) => {
    await page.mount(mountTwoSeries('heading="Revenue" heading-level="h4"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    expect(await chart.heading.evaluate(el => el.tagName)).toBe('H4')
  })

  test('without heading and subheading no header is rendered', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.chart).toBeVisible()
    await expect(chart.heading).toHaveCount(0)
    await expect(chart.subheading).toHaveCount(0)
  })

  test('the heading names the figure when there is no aria-label or aria-labelledby, and nothing warns', async ({
    page,
  }) => {
    const warnings: string[] = []
    page.on('console', message => {
      if (message.type() === 'warning') warnings.push(message.text())
    })
    await page.mount(mountTwoSeries('heading="Revenue"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.figure).toHaveAccessibleName('Revenue')
    await chart.el.evaluate((el: HTMLDsLineChartElement) => el.setAttribute('x-axis', ''))
    await expect(chart.xAxisGroup).toHaveCount(1)
    expect(warnings.filter(text => text.includes('accessible name'))).toHaveLength(0)
  })

  test('aria-label wins over the heading', async ({ page }) => {
    await page.mount(mountTwoSeries('heading="Revenue" aria-label="Revenue and costs"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.figure).toHaveAttribute('aria-label', 'Revenue and costs')
  })

  test('the figure is described by a summary with series count and ranges', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.summary).toContainText('2 series. X axis from 1 to 3. Y axis from 0 to 30.')
    await expect(chart.summary).toContainText('Data table available below the chart.')
    const id = await chart.summary.getAttribute('id')
    await expect(chart.figure).toHaveAttribute('aria-describedby', id!)
  })

  test('the summary lists reference lines', async ({ page }) => {
    await page.mount(mountTwoSeries(`aria-label="Chart" show-ref-lines ${REF_LINES}`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.summary).toContainText('Reference line Target: 25')
  })

  test('empty results say "No data" and offer nothing focusable', async ({ page }) => {
    await page.mount(`<ds-line-chart aria-label="Chart" view="[600,400]" legend></ds-line-chart>`)
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.summary).toHaveText('No data')
    await expect(chart.grid).toHaveCount(0)
    await expect(chart.tableToggle).toHaveCount(0)
    await expect(chart.el.locator('[tabindex="0"], button')).toHaveCount(0)
  })
})

test.describe('grid semantics', () => {
  test('points are gridcells in one row per series, named series, x and y', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)

    await expect(chart.grid).toHaveAttribute('aria-rowcount', '2')
    await expect(chart.grid).toHaveAttribute('aria-label', 'Chart, data points')
    const hint = await chart.grid.getAttribute('aria-describedby')
    await expect(chart.el.locator(`#${hint}`)).toContainText('Use arrow keys')
    await expect(chart.cells).toHaveCount(6)
    await expect(chart.cell('Revenue', 1)).toHaveAttribute('aria-label', 'Revenue, 2, 30')
    await expect(chart.cell('Costs', 2)).toHaveAttribute('aria-label', 'Costs, 3, 18')
    await expect(chart.cell('Costs', 2)).toHaveAttribute('aria-colindex', '4')
    await expect(chart.el.locator('[role="row"]').nth(1)).toHaveAttribute('aria-rowindex', '2')
    await expect(chart.el.locator('[role="rowheader"]').first()).toHaveText('Revenue')
  })

  test('a range point adds the range to its name', async ({ page }) => {
    await page.mount(
      `<ds-line-chart aria-label="Chart" view="[600,400]" data='${JSON.stringify(RANGE_RESULTS)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.cell('Temp', 0)).toHaveAttribute('aria-label', 'Temp, 1, 10, range 5 to 15')
  })

  test('the formatters of the tooltip shape the cell name', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.tooltipFormatting = ctx => `${ctx.series} at ${ctx.formattedName}: ${ctx.formattedValue} CHF`
    })
    await expect(chart.cell('Revenue', 1)).toHaveAttribute('aria-label', 'Revenue at 2: 30 CHF')
  })

  test('tooltipDisabled keeps the cell names', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart" tooltip-disabled'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.cell('Revenue', 1)).toHaveAttribute('aria-label', 'Revenue, 2, 30')
  })

  test('decorative layers are hidden from assistive technology', async ({ page }) => {
    await page.mount(mountTwoSeries('x-axis y-axis show-ref-lines ' + REF_LINES))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.chart).toHaveAttribute('role', 'none')
    await expect(chart.xAxisGroup).toHaveAttribute('aria-hidden', 'true')
    await expect(chart.el.locator('.ds-line-chart__series-group')).toHaveAttribute('aria-hidden', 'true')
    await expect(chart.el.locator('.ds-line-chart__ref').first()).toHaveAttribute('aria-hidden', 'true')
    await expect(chart.markers('Revenue').first().locator('xpath=ancestor::*[@aria-hidden="true"]')).toHaveCount(1)
    await expect(chart.el.locator('svg[part="chart"] title, svg[part="chart"] desc')).toHaveCount(0)
  })

  test('exactly one cell is a tab stop', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.cells).toHaveCount(6)
    await expect(chart.el.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
    await expect(chart.el.locator('[role="gridcell"][tabindex="-1"]')).toHaveCount(5)
    await expect(chart.cell('Revenue', 0)).toHaveAttribute('tabindex', '0')
  })
})

test.describe('grid keyboard', () => {
  test('Tab enters the grid, shows the tooltip and emits dsActivate', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    const activate = await chart.el.spyOnEvent('dsActivate')

    await page.keyboard.press('Tab')

    await expect(chart.cell('Revenue', 0)).toBeFocused()
    await expect(chart.tooltip).toBeVisible()
    await expect(chart.tooltip).toContainText('Revenue')
    expect(activate).toHaveReceivedEventDetail({ value: { name: 'Revenue' }, entries: [{ name: 'Revenue' }] })
    await expect(chart.el.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
  })

  test('arrow keys move along the series and across series', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.keyboard.press('Tab')

    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 1)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(chart.cell('Costs', 1)).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(chart.cell('Costs', 0)).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(chart.cell('Costs', 0)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(chart.cell('Revenue', 0)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(chart.cell('Revenue', 0)).toBeFocused()
  })

  test('Home, End, Ctrl+Home, Ctrl+End and PageDown jump', async ({ page }) => {
    const long = [
      { name: 'S1', series: Array.from({ length: 25 }, (_, i) => ({ name: i + 1, value: i })) },
      { name: 'S2', series: Array.from({ length: 25 }, (_, i) => ({ name: i + 1, value: 2 * i })) },
    ]
    await page.mount(
      `<ds-line-chart aria-label="Chart" view="[900,400]" data='${JSON.stringify(long)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.keyboard.press('Tab')

    await page.keyboard.press('End')
    await expect(chart.cell('S1', 24)).toBeFocused()
    await page.keyboard.press('Home')
    await expect(chart.cell('S1', 0)).toBeFocused()
    await page.keyboard.press('PageDown')
    await expect(chart.cell('S1', 10)).toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(chart.cell('S1', 0)).toBeFocused()
    await page.keyboard.press('Control+End')
    await expect(chart.cell('S2', 24)).toBeFocused()
    await page.keyboard.press('Control+Home')
    await expect(chart.cell('S1', 0)).toBeFocused()
  })

  test('moving to another series swaps dsActivate and dsDeactivate', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const activate = await chart.el.spyOnEvent('dsActivate')
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowDown')

    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-active/)
    await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-inactive/)
    expect(activate).toHaveReceivedEventTimes(2)
    expect(deactivate).toHaveReceivedEventTimes(1)
  })

  test('Enter and Space emit dsSelect like a click', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')

    await page.keyboard.press('Enter')
    expect(select).toHaveReceivedEventDetail({ source: 'point', series: 'Revenue', name: 2, value: 30 })
    await page.keyboard.press('Space')
    expect(select).toHaveReceivedEventTimes(2)
    await expect(chart.cell('Revenue', 1)).toBeFocused()
  })

  test('Escape hides the tooltip, keeps focus, and an arrow key brings it back', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.keyboard.press('Tab')
    await expect(chart.tooltip).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
    await expect(chart.cell('Revenue', 0)).toBeFocused()

    await page.keyboard.press('ArrowRight')
    await expect(chart.tooltip).toBeVisible()
  })

  test('Escape reaches outer listeners with and without a tooltip', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.evaluate(() => {
      ;(window as any).escapes = 0
      document.addEventListener('keydown', e => e.key === 'Escape' && (window as any).escapes++)
    })
    await expect(chart.chart).toBeVisible()
    await page.keyboard.press('Escape')
    expect(await page.evaluate(() => (window as any).escapes)).toBe(1)

    await page.keyboard.press('Tab')
    await expect(chart.tooltip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
    expect(await page.evaluate(() => (window as any).escapes)).toBe(2)
  })

  test('Tab leaves the grid, hides the tooltip and emits dsDeactivate', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart" legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')

    await expect(chart.tooltip).toBeHidden()
    await expect(chart.legendItem('Revenue')).toBeFocused()
    expect(deactivate.length).toBeGreaterThan(0)
  })

  test('the roving cell is remembered when focus returns', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart" legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(chart.cell('Revenue', 1)).toBeFocused()
  })

  test('new results keep the focused series and x, else the nearest x', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 2)).toBeFocused()

    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.data = [
        {
          name: 'Revenue',
          series: [
            { name: 1, value: 1 },
            { name: 2, value: 2 },
          ],
        },
        {
          name: 'Costs',
          series: [
            { name: 1, value: 1 },
            { name: 2, value: 2 },
          ],
        },
      ]
    })
    await expect(chart.cell('Revenue', 1)).toBeFocused()
  })
})

test.describe('focus ring', () => {
  test('a keyboard-focused cell draws an SVG ring, a pointer click does not', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.focusRing).toHaveCount(0)

    await page.keyboard.press('Tab')
    await expect(chart.focusRing).toHaveCount(1)
    await expect(chart.focusRing).toHaveCSS('stroke-width', '2px')
    const ring = (await chart.focusRing.boundingBox())!
    const cell = (await chart.cell('Revenue', 0).boundingBox())!
    expect(Math.abs(ring.x + ring.width / 2 - (cell.x + cell.width / 2))).toBeLessThan(1)

    await page.keyboard.press('Tab')
    await expect(chart.focusRing).toHaveCount(0)
    await chart.hoverPoint('Revenue', 1)
    await page.mouse.down()
    await page.mouse.up()
    await expect(chart.focusRing).toHaveCount(0)
  })

  test('the ring paints after the series and in forced colors uses Highlight', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.keyboard.press('Tab')
    await expect(chart.focusRing).toHaveCount(1)

    const order = await chart.el.evaluate(host => {
      const root = host.shadowRoot!
      const ring = root.querySelector('.ds-line-chart__focus-ring')!
      const line = root.querySelector('.ds-line-chart__line')!
      return Boolean(line.compareDocumentPosition(ring) & Node.DOCUMENT_POSITION_FOLLOWING)
    })
    expect(order).toBe(true)
    const highlight = await page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.color = 'Highlight'
      document.body.appendChild(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    })
    await expect(chart.focusRing).toHaveCSS('stroke', highlight)
  })
})

test.describe('data table', () => {
  test('the toggle starts closed and opens a table of x by series', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Sales"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.tableToggle).toHaveText('Data table')
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(chart.table).toHaveCount(0)

    await chart.tableToggle.click()

    await expect(chart.tableToggle).toHaveText('Data table')
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'true')
    const controls = await chart.tableToggle.getAttribute('aria-controls')
    await expect(chart.el.locator(`#${controls}`)).toHaveCount(1)
    await expect(chart.table.locator('caption')).toContainText('Sales')
    expect(await texts(chart.table.locator('thead th[scope="col"]'))).toEqual(['Revenue', 'Costs'])
    expect(await texts(chart.table.locator('tbody th[scope="row"]'))).toEqual(['1', '2', '3'])
    expect(await texts(chart.table.locator('tbody tr').nth(1).locator('td'))).toEqual(['30', '12'])

    await chart.tableToggle.click()
    await expect(chart.table).toHaveCount(0)
    await expect(chart.tableToggle).toBeFocused()
  })

  test('showDataTable renders the table open from the start and the toggle still closes it', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Sales" show-data-table'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(chart.tableToggle).toHaveText('Data table')
    await expect(chart.table).toHaveCount(1)

    await chart.tableToggle.click()
    await expect(chart.table).toHaveCount(0)
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'false')
    await chart.tableToggle.click()
    await expect(chart.table).toHaveCount(1)
  })

  test('missing values read "No value" and ranges are spelled out', async ({ page }) => {
    const ragged = [
      {
        name: 'A',
        series: [
          { name: 1, value: 1, min: 0, max: 2 },
          { name: 2, value: 2 },
        ],
      },
      { name: 'B', series: [{ name: 2, value: 5 }] },
    ]
    await page.mount(
      `<ds-line-chart aria-label="Chart" view="[600,400]" data='${JSON.stringify(ragged)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await chart.tableToggle.click()
    await expect(chart.table).toHaveCount(1)
    expect(await texts(chart.table.locator('tbody tr').nth(0).locator('td'))).toEqual(['1 (range 0 to 2)', 'No value'])
  })

  test('reference lines are listed after the table', async ({ page }) => {
    await page.mount(mountTwoSeries(`aria-label="Chart" show-ref-lines ${REF_LINES}`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await chart.tableToggle.click()
    await expect(chart.el.locator('.ds-line-chart__table-refs')).toContainText('Reference line Target: 25')
  })

  test('the table rows follow the brush range', async ({ page }) => {
    await page.mount(mountSized('timeline aria-label="Chart"', '100%', '320px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.tableToggle.click()
    await expect(chart.table.locator('tbody tr')).toHaveCount(3)
    await chart.dragTimelineHandle('start', 0.4)
    await expect(chart.table.locator('tbody tr')).toHaveCount(2)
  })

  test('a wide table scrolls in a focusable named region', async ({ page }) => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      name: `Series number ${i}`,
      series: [
        { name: 1, value: i },
        { name: 2, value: i },
      ],
    }))
    await page.mount(
      `<div style="width: 300px"><ds-line-chart aria-label="Chart" view="[300,200]" data='${JSON.stringify(many)}'></ds-line-chart></div>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.tableToggle.click()
    const wrap = chart.el.locator('.ds-line-chart__table-wrap')
    await expect(wrap).toHaveAttribute('tabindex', '0')
    await expect(wrap).toHaveAttribute('role', 'region')
    await expect(wrap).toHaveAttribute('aria-label', /Chart/)
  })

  test('a narrow table does not take a tab stop', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.tableToggle.click()
    await expect(chart.el.locator('.ds-line-chart__table-wrap')).not.toHaveAttribute('tabindex', /.*/)
  })
})

test.describe('target sizes and tab order', () => {
  test('legend entries, reset and the table toggle are at least 24 px', async ({ page }) => {
    await page.mount(mountSized('legend timeline aria-label="Chart"', '100%', '320px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expectMinTargetSize(chart.legendItem('Revenue'))
    await expectMinTargetSize(chart.legendItem('Costs'))
    await expectMinTargetSize(chart.tableToggle)
    await chart.clickTimelineAt(0.9)
    await page.mouse.move(0, 0)
    await expectMinTargetSize(chart.resetZoom)
    await expectMinTargetSize(chart.timelineHandle('start'))
    await expectMinTargetSize(chart.timelineHandle('end'))
  })

  test('data point hit areas are 24 px circles', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expectMinTargetSize(chart.cell('Revenue', 1))
  })

  test('tab order is plot, thumbs, reset, legend, table toggle', async ({ page }) => {
    await page.mount(mountSized('legend timeline aria-label="Chart"', '100%', '320px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.keyboard.press('Tab')
    await expect(chart.cell('Revenue', 0)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(chart.timelineHandle('start')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(chart.resetZoom).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(chart.timelineHandle('end')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(chart.resetZoom).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(chart.legendItem('Revenue')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(chart.legendItem('Costs')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(chart.tableToggle).toBeFocused()
  })

  test('reset moves focus to the start thumb', async ({ page }) => {
    await page.mount(mountSized('timeline aria-label="Chart"', '100%', '320px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.clickTimelineAt(0.9)
    await chart.resetZoom.focus()
    await page.keyboard.press('Enter')
    await expect(chart.timelineHandle('start')).toBeFocused()
  })
})

const THREE_SERIES = ['A', 'B', 'C'].map((name, index) => ({
  name,
  series: [
    { name: 1, value: 10 + index },
    { name: 2, value: 20 + index },
  ],
}))

const mountThree = (attributes: string) =>
  `<ds-line-chart view="[600,400]" ${attributes} data='${JSON.stringify(THREE_SERIES)}'></ds-line-chart>`

test.describe('colors', () => {
  test('the default palette colors the series without tokens being defined', async ({ page }) => {
    await page.mount(mountThree(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', 'rgb(0, 13, 110)')
    await expect(chart.seriesPath('B')).toHaveCSS('stroke', 'rgb(217, 48, 76)')
  })

  test('scheme.domain replaces the palette, as JSON or property', async ({ page }) => {
    await page.mount(mountThree(`scheme='{"domain":["#ff0000","#00ff00"]}'`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', 'rgb(255, 0, 0)')
    await expect(chart.seriesPath('B')).toHaveCSS('stroke', 'rgb(0, 255, 0)')
    await expect(chart.seriesPath('C')).toHaveCSS('stroke', 'rgb(255, 0, 0)')

    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.scheme = { domain: ['#0000ff'] }
    })
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', 'rgb(0, 0, 255)')
    await expect(chart.legendItems).toHaveCount(0)
  })

  test('customColors as a list wins over the scheme and the legend follows', async ({ page }) => {
    await page.mount(
      mountThree(`legend scheme='{"domain":["#ff0000","#00ff00"]}' custom-colors='[{"name":"B","value":"#0000ff"}]'`),
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', 'rgb(255, 0, 0)')
    await expect(chart.seriesPath('B')).toHaveCSS('stroke', 'rgb(0, 0, 255)')
    await expect(chart.legendItem('B').locator('line')).toHaveCSS('stroke', 'rgb(0, 0, 255)')
  })

  test('customColors as a function is a JS property', async ({ page }) => {
    await page.mount(mountThree(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.customColors = name => (name === 'C' ? '#123456' : '')
    })
    await expect(chart.seriesPath('C')).toHaveCSS('stroke', 'rgb(18, 52, 86)')
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', 'rgb(0, 13, 110)')
  })

  test('colors never change the marker or the dash', async ({ page }) => {
    await page.mount(mountThree(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const before = await chart.markers('B').first().getAttribute('d')
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.customColors = [{ name: 'B', value: '#ff00ff' }]
    })
    await expect(chart.markers('B').first()).toHaveCSS('stroke', 'rgb(255, 0, 255)')
    await expect(chart.markers('B').first()).toHaveAttribute('d', before!)
  })

  test('schemeType linear colors the line and points by value', async ({ page }) => {
    await page.mount(mountThree(`scheme-type="linear" scheme='{"domain":["#000000","#ff0000"]}'`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', /^url\(/)
    const stops = chart.valueGradientStops
    await expect(stops).toHaveCount(2)
    await expect(stops.first()).toHaveCSS('stop-color', 'rgb(0, 0, 0)')
    await expect(stops.last()).toHaveCSS('stop-color', 'rgb(255, 0, 0)')
    await expect(chart.markers('A').first()).toHaveCSS('stroke', 'rgb(0, 0, 0)')
    await expect(chart.markers('C').last()).toHaveCSS('stroke', 'rgb(255, 0, 0)')
  })

  test('schemeType quantile colors the line and points by value bucket', async ({ page }) => {
    await page.mount(mountThree(`scheme-type="quantile" scheme='{"domain":["#000000","#ff0000"]}'`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', /^url\(/)
    await expect(chart.valueGradientStops).toHaveCount(4)
    await expect(chart.markers('A').first()).toHaveCSS('stroke', 'rgb(0, 0, 0)')
    await expect(chart.markers('C').last()).toHaveCSS('stroke', 'rgb(255, 0, 0)')
  })

  test('a custom color keeps a solid line under a value scheme', async ({ page }) => {
    await page.mount(
      mountThree(
        `scheme-type="linear" custom-colors='[{"name":"B","value":"#0000ff"}]' scheme='{"domain":["#000000","#ff0000"]}'`,
      ),
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('B')).toHaveCSS('stroke', 'rgb(0, 0, 255)')
    await expect(chart.markers('B').first()).toHaveCSS('stroke', 'rgb(0, 0, 255)')
  })

  test('gradient is accepted and has no effect', async ({ page }) => {
    await page.mount(mountThree(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const before = await chart.seriesPath('A').getAttribute('d')
    await setAttr(chart, 'gradient')
    await expect(chart.chart).toBeVisible()
    await expect(chart.el.locator('linearGradient')).toHaveCount(0)
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', 'rgb(0, 13, 110)')
    await expect(chart.seriesPath('A')).toHaveAttribute('d', before!)
  })
})

const SIX_SERIES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name, index) => ({
  name,
  series: [
    { name: 1, value: 10 + index * 3 },
    { name: 2, value: 20 + index * 2 },
    { name: 3, value: 15 + index },
  ],
}))

const mountSix = (attributes: string) =>
  `<ds-line-chart view="[600,400]" ${attributes} data='${JSON.stringify(SIX_SERIES)}'></ds-line-chart>`

const tokenColor = (page: import('@playwright/test').Page, token: string) =>
  page.evaluate((name: string) => {
    const probe = document.createElement('span')
    probe.style.color = `var(${name})`
    document.body.appendChild(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }, token)

test.describe('named color schemes (gate decision 26)', () => {
  for (const family of ['red', 'green', 'purple', 'tangerine']) {
    test(`scheme="${family}" colors series 1 to 5 with the family tokens and series 6 with the primary accent`, async ({
      page,
    }) => {
      await page.mount(mountSix(`scheme="${family}" legend`))
      const chart = new DsLineChart(page.locator('ds-line-chart'))
      const names = ['A', 'B', 'C', 'D', 'E']
      for (const [index, name] of names.entries()) {
        const expected = await tokenColor(page, `--ds-chart-scheme-${family}-color-${index + 1}`)
        expect(expected).not.toBe('rgba(0, 0, 0, 0)')
        await expect(chart.seriesPath(name)).toHaveCSS('stroke', expected)
        await expect(chart.legendItem(name).locator('line')).toHaveCSS('stroke', expected)
      }
      const accent = await tokenColor(page, '--ds-chart-color-1')
      await expect(chart.seriesPath('F')).toHaveCSS('stroke', accent)
    })
  }

  test('series 7 restarts the family colors with the next dash pattern', async ({ page }) => {
    await page.mount(mountSix('scheme="red"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('G')).toHaveCSS('stroke', await tokenColor(page, '--ds-chart-scheme-red-color-1'))
    await expect(chart.seriesPath('A')).not.toHaveAttribute('stroke-dasharray', /.+/)
    await expect(chart.seriesPath('G')).toHaveAttribute('stroke-dasharray', /.+/)
  })

  test('markers stay under a named scheme', async ({ page }) => {
    await page.mount(mountSix('scheme="green"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.markers('A')).toHaveCount(3)
  })

  test('an unknown name falls back to the default palette', async ({ page }) => {
    await page.mount(mountSix('scheme="magenta"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', 'rgb(0, 13, 110)')
  })

  test('a custom { domain } object still works next to the names', async ({ page }) => {
    await page.mount(mountSix(`scheme='{"domain":["#ff0000"]}'`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('B')).toHaveCSS('stroke', 'rgb(255, 0, 0)')
  })

  test('schemeType linear and quantile use the family colors', async ({ page }) => {
    await page.mount(mountSix('scheme="purple" scheme-type="linear"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.seriesPath('A')).toHaveCSS('stroke', /^url\(/)
    const first = await tokenColor(page, '--ds-chart-scheme-purple-color-1')
    await expect(chart.markers('A').first()).toHaveCSS('stroke', first)

    await chart.el.evaluate((el: HTMLDsLineChartElement) => el.setAttribute('scheme-type', 'quantile'))
    await expect(chart.markers('A').first()).toHaveCSS('stroke', first)
  })

  test('the data table works under a named scheme', async ({ page }) => {
    await page.mount(mountSix('scheme="tangerine" aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.tableToggle.click()
    await expect(chart.table).toBeVisible()
  })
})

test.describe('line width (gate decision 25)', () => {
  test('the series line is as wide on screen as the line-width token', async ({ page }) => {
    await page.mount(mountSized('aria-label="Chart"', '100%', '320px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const token = await page.evaluate(() => {
      const probe = document.createElement('div')
      probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--ds-chart-line-width);'
      document.body.appendChild(probe)
      const width = probe.getBoundingClientRect().width
      probe.remove()
      return width
    })
    expect(token).toBeGreaterThan(0)
    const effective = await chart.seriesPath('Revenue').evaluate((path: SVGGeometryElement) => {
      return parseFloat(getComputedStyle(path).strokeWidth) * path.getScreenCTM()!.a
    })
    expect(effective).toBeCloseTo(token, 1)
  })
})

test.describe('repair round: G findings', () => {
  test('G1: pointer moves inside one column do not re-run tooltipFormatting per cell', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      ;(window as any).formatterCalls = 0
      el.tooltipFormatting = ctx => {
        ;(window as any).formatterCalls++
        return `${ctx.series}: ${ctx.formattedValue}`
      }
    })
    await expect(chart.cells).toHaveCount(6)
    await chart.hoverAt(0.5, 0.9)
    await expect(chart.tooltip).toBeVisible()
    const before = await page.evaluate(() => (window as any).formatterCalls)
    for (const y of [0.88, 0.92, 0.9, 0.94, 0.86]) await chart.hoverAt(0.5, y)
    await expect.poll(async () => page.evaluate(() => (window as any).formatterCalls), { timeout: 500 }).toBe(before)
  })

  test('G2: wrongly shaped JSON renders an empty chart instead of crashing', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    for (const [attribute, value] of [
      ['data', '{}'],
      ['data', '5'],
      ['data', 'null'],
      ['data', '[{"name":"A"}]'],
      ['active-entries', '{}'],
      ['reference-lines', '{}'],
      ['x-axis-ticks', '{}'],
      ['y-axis-ticks', '{}'],
      ['view', '{}'],
    ]) {
      await page.mount(`<ds-line-chart ${attribute}='${value}' show-ref-lines x-axis y-axis></ds-line-chart>`)
      await expect(new DsLineChart(page.locator('ds-line-chart')).chart).toBeVisible()
    }
    expect(errors).toEqual([])
  })

  test('G3: a click far from any point selects nothing', async ({ page }) => {
    await page.mount(mountTwoSeries(''))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')
    const box = (await chart.chart.boundingBox())!
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.95)
    expect(select).toHaveReceivedEventTimes(0)
  })

  test('G3: a point click emits with tooltip-disabled', async ({ page }) => {
    await page.mount(mountTwoSeries('tooltip-disabled'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')
    await chart.clickPoint('Revenue', 1)
    expect(select).toHaveReceivedEventDetail({ source: 'point', series: 'Revenue', name: 2, value: 30 })
  })

  test('G4: the timeline spans the unbrushed x domain', async ({ page }) => {
    await page.mount(mountTwoSeries('timeline x-scale-min="0" x-scale-max="4"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.timelineHandle('start')).toHaveAttribute('aria-valuemin', '0')
    await expect(chart.timelineHandle('end')).toHaveAttribute('aria-valuemax', '4')
  })

  test('G6: clearing view measures the container again', async ({ page }) => {
    await page.mount(
      `<div style="width: 300px"><ds-line-chart view="[600,400]" data='${JSON.stringify(TWO_SERIES)}'></ds-line-chart></div>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.chart).toHaveAttribute('viewBox', /^0 0 600 400$/)
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.view = undefined
    })
    await expect(chart.chart).toHaveAttribute('viewBox', /^0 0 300 /)
  })

  test('G7: dragging a handle keeps the grab offset', async ({ page }) => {
    await page.mount(mountTwoSeries('timeline'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const track = (await chart.el.locator('.ds-line-chart__timeline-track').boundingBox())!
    const thumb = (await chart.timelineHandle('start').boundingBox())!
    const y = thumb.y + thumb.height / 2
    const startX = thumb.x + thumb.width / 2
    await page.mouse.move(startX, y)
    await page.mouse.down()
    await page.mouse.move(startX + 50, y, { steps: 6 })
    await page.mouse.up()
    const value = Number(await chart.timelineHandle('start').getAttribute('aria-valuenow'))
    expect(value).toBeCloseTo(1 + (50 / track.width) * 2, 2)
  })

  test('G8: events and tooltip context carry the original x and the parsed date', async ({ page }) => {
    const data = [
      {
        name: 'A',
        series: [
          { name: '2024-01-01', value: 3 },
          { name: '2024-02-01', value: 5 },
        ],
      },
    ]
    await page.mount(
      `<ds-line-chart view="[600,400]" x-scale-type="time" data='${JSON.stringify(data)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.tooltipFormatting = ctx => `${typeof ctx.name}|${ctx.name}|${ctx.date instanceof Date}`
      el.addEventListener('dsSelect', (event: Event) => {
        const detail = (event as CustomEvent).detail
        ;(window as any).selected = `${typeof detail.name}|${detail.name}|${detail.date instanceof Date}`
      })
    })
    await chart.clickPoint('A', 0)
    expect(await page.evaluate(() => (window as any).selected)).toBe('string|2024-01-01|true')
    await expect(chart.tooltip).toContainText('string|2024-01-01|true')
  })

  test('G9: a throwing or non-string formatter does not blank the chart', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.mount(mountTwoSeries('x-axis y-axis aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.tooltipFormatting = () => {
        throw new Error('boom')
      }
      el.xAxisTickFormatting = (() => 5) as never
      el.seriesTooltipFormatting = (() => ({})) as never
    })
    await expect(chart.cells).toHaveCount(6)
    await chart.hoverAt(0.5, 0.5)
    await expect(chart.tooltip).toBeVisible()
    expect(errors).toEqual([])
  })

  test('G10: a brush narrower than the point spacing keeps a column', async ({ page }) => {
    await page.mount(mountTwoSeries('timeline aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.dragTimelineHandle('start', 0.3)
    await chart.dragTimelineHandle('end', 0.35)
    await expect(chart.cells.first()).toBeAttached()
    await expect(chart.summary).not.toContainText('No data')
  })

  test('G11: Escape hides the tooltip and still reaches the page', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.evaluate(() => {
      ;(window as any).escapes = 0
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape') (window as any).escapes++
      })
    })
    await chart.cell('Revenue', 0).focus()
    await expect(chart.tooltip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
    expect(await page.evaluate(() => (window as any).escapes)).toBe(1)
  })

  test('G12: a stale brush and tooltip do not survive timeline, scale type and data changes', async ({ page }) => {
    await page.mount(mountTwoSeries('timeline'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.dragTimelineHandle('start', 0.4)
    await expect(chart.resetZoom).toBeVisible()
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.timeline = false
    })
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.timeline = true
    })
    await expect(chart.resetZoom).toHaveCount(0)
    await chart.dragTimelineHandle('start', 0.4)
    await expect(chart.resetZoom).toBeVisible()
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.xScaleType = 'ordinal'
    })
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.xScaleType = 'linear'
    })
    await expect(chart.resetZoom).toHaveCount(0)
    await chart.hoverAt(0.5, 0.5)
    await expect(chart.tooltip).toBeVisible()
    await chart.el.evaluate((el: HTMLDsLineChartElement) => {
      el.data = [{ name: 'Other', series: [{ name: 1, value: 1 }] }]
    })
    await expect(chart.tooltip).toBeHidden()
  })

  test('G15: the tooltip of a focused cell follows page scroll', async ({ page }) => {
    await page.mount(
      `<div style="height: 600px"></div>${mountTwoSeries('aria-label="Chart"')}<div style="height: 1500px"></div>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.cell('Revenue', 1).focus()
    await expect(chart.tooltip).toBeVisible()
    const offset = async () =>
      (await chart.tooltip.boundingBox())!.y - (await chart.cell('Revenue', 1).boundingBox())!.y
    const before = await offset()
    await page.mouse.wheel(0, 200)
    await expect.poll(async () => Math.abs((await offset()) - before)).toBeLessThan(3)
  })
})

const DENSE = [
  {
    name: 'Revenue',
    series: Array.from({ length: 60 }, (_, i) => ({ name: i + 1, value: 40 + Math.round(20 * Math.sin(i / 5)) })),
  },
]

const mountDense = (attributes = '') =>
  `<ds-line-chart view="[600,400]" aria-label="Dense" ${attributes} data='${JSON.stringify(DENSE)}'></ds-line-chart>`

test.describe('repair round: forced colors and highlight (B1, B2)', () => {
  test('B1: in forced colors line, marker, swatch and tooltip swatch follow the system colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(mountTwoSeries('x-axis legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const axis = await chart.el
      .locator('.ds-line-chart__axis-line')
      .first()
      .evaluate(el => getComputedStyle(el).stroke)
    await expect(chart.seriesPath('Revenue')).toHaveCSS('stroke', axis)
    await expect(chart.seriesPath('Costs')).toHaveCSS('stroke', axis)
    await expect(chart.markers('Costs').first()).toHaveCSS('stroke', axis)
    await expect(chart.legendItem('Costs').locator('svg line')).toHaveCSS('stroke', axis)
    await chart.hoverPoint('Costs', 1)
    await expect(chart.tooltip.locator('svg line').first()).toHaveCSS('stroke', axis)
  })

  test('B1: the timeline line has a forced-colors override', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(mountTwoSeries('timeline'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const text = await page.evaluate(() => {
      const probe = document.createElement('div')
      probe.style.color = 'CanvasText'
      document.body.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    })
    await expect(chart.el.locator('.ds-line-chart__timeline-line').first()).toHaveCSS('stroke', text)
  })

  test('B2: dimming is off and the highlighted series is drawn thicker on legend hover', async ({ page }) => {
    await page.mount(mountTwoSeries('legend'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const width = async (name: string) =>
      parseFloat(await chart.seriesPath(name).evaluate(el => getComputedStyle(el).strokeWidth))
    const base = await width('Revenue')
    await chart.legendItem('Revenue').hover()
    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-inactive/)
    await expect(chart.seriesGroup('Costs')).toHaveCSS('opacity', '1')
    expect(await width('Revenue')).toBeGreaterThan(await width('Costs'))
    expect(await width('Costs')).toBe(base)
  })

  test('B2: activeEntries and keyboard focus use the same thicker line', async ({ page }) => {
    await page.mount(mountTwoSeries(`aria-label="Chart" active-entries='[{"name":"Costs"}]'`))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const width = async (name: string) =>
      parseFloat(await chart.seriesPath(name).evaluate(el => getComputedStyle(el).strokeWidth))
    expect(await width('Costs')).toBeGreaterThan(await width('Revenue'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => (el.activeEntries = []))
    await chart.cell('Revenue', 0).focus()
    await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-active/)
    expect(await width('Revenue')).toBeGreaterThan(await width('Costs'))
  })
})

test.describe('repair round: names and table (B3, B8, B9, B10)', () => {
  test('B3: axis titles are part of the summary, the caption and the table corner', async ({ page }) => {
    await page.mount(
      mountTwoSeries('aria-label="Sales" x-axis y-axis x-axis-label="Year" y-axis-label="Amount" show-data-table'),
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.summary).toContainText('X axis (Year)')
    await expect(chart.summary).toContainText('Y axis (Amount)')
    await expect(chart.table.locator('caption')).toContainText('Year')
    await expect(chart.table.locator('caption')).toContainText('Amount')
    await expect(chart.table.locator('thead th').first()).toHaveText('Year')
  })

  test('B3: without a label the table corner is still a header cell', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Sales" show-data-table'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.table.locator('thead td')).toHaveCount(0)
    await expect(chart.table.locator('thead th').first()).toHaveText('X axis')
  })

  test('B3: yAxisTickFormatting feeds the cell names', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Sales"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.el.evaluate((el: HTMLDsLineChartElement) => (el.yAxisTickFormatting = value => `${value} CHF`))
    await expect(chart.cell('Revenue', 1)).toHaveAttribute('aria-label', /30 CHF/)
  })

  test('B8: the rowheader is column 1, cells start at 2 and the grid has a column count', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.el.locator('[role="rowheader"]').first()).toHaveAttribute('aria-colindex', '1')
    await expect(chart.cell('Revenue', 0)).toHaveAttribute('aria-colindex', '2')
    await expect(chart.grid).toHaveAttribute('aria-colcount', '4')
  })

  test('B9: the heading names the figure through aria-labelledby', async ({ page }) => {
    await page.mount(mountTwoSeries('heading="Revenue and costs"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.figure).not.toHaveAttribute('aria-label', /.*/)
    await expect(chart.figure).toHaveAttribute('aria-labelledby', /-heading$/)
    await expect(chart.heading).toHaveAttribute('id', /-heading$/)
    await expect(chart.figure).toHaveAccessibleName('Revenue and costs')
  })

  test('B9: summary and hint are hidden and still describe the figure and the grid', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.summary).toHaveAttribute('hidden', '')
    await expect(chart.el.locator('[id$="-hint"]')).toHaveAttribute('hidden', '')
    await english(page)
    await expect(chart.figure).toHaveAccessibleDescription(/series/i)
  })

  test('B9: the table toggle keeps one label and aria-expanded carries the state', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    await expect(chart.tableToggle).toHaveText('Data table')
    await chart.tableToggle.click()
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(chart.tableToggle).toHaveText('Data table')
  })

  test('B10: the series count follows the plural rules of the language', async ({ page }) => {
    await page.mount(
      `<ds-line-chart view="[600,400]" aria-label="Chart" data='${JSON.stringify(RESULTS)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.evaluate(() => ((window as any).DesignSystem.config.language = 'de'))
    await expect(chart.summary).toContainText(/^1 Reihe\./)
    await chart.el.evaluate((el: HTMLDsLineChartElement, data) => (el.data = data), TWO_SERIES)
    await expect(chart.summary).toContainText(/^2 Reihen\./)
  })
})

test.describe('repair round: pointer and focus (B4, B5, B6, B7)', () => {
  test('B4: the tooltip can be reached with points closer than 16 px', async ({ page }) => {
    await page.mount(mountDense())
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.hoverAt(0.3, 0.3)
    await expect(chart.tooltip).toBeVisible()
    const box = (await chart.tooltip.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 150 })
    await expect.poll(() => chart.tooltip.evaluate(el => el.matches(':hover'))).toBe(true)
    await expect(chart.tooltip).toBeVisible()
  })

  test('B4: moving away from the tooltip still follows the pointer to the next column', async ({ page }) => {
    await page.mount(mountDense())
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.hoverAt(0.3, 0.3)
    const title = chart.tooltip.locator('.ds-line-chart__tooltip-title')
    const first = await title.textContent()
    await chart.hoverAt(0.6, 0.3)
    await expect(title).not.toHaveText(first!)
  })

  test('B5: the focus ring clears every marker shape and has a halo', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.keyboard.press('Tab')
    await expect(chart.focusRing).toHaveCount(1)
    const radius = Number(await chart.focusRing.getAttribute('r'))
    expect(radius).toBeGreaterThanOrEqual(10.5)
    await expect(chart.el.locator('.ds-line-chart__focus-ring-halo')).toHaveCount(1)
  })

  test('B6: a flipped tooltip does not cover the focus ring', async ({ page }) => {
    await page.mount(
      `<div style="display: flex; justify-content: flex-end">${mountTwoSeries('aria-label="Chart"')}</div>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.cell('Revenue', 2).focus()
    await expect(chart.tooltip).toBeVisible()
    const tooltip = (await chart.tooltip.boundingBox())!
    const ring = (await chart.focusRing.boundingBox())!
    const separated =
      tooltip.x + tooltip.width <= ring.x + 0.5 ||
      tooltip.x >= ring.x + ring.width - 0.5 ||
      tooltip.y + tooltip.height <= ring.y + 0.5 ||
      tooltip.y >= ring.y + ring.height - 0.5
    expect(separated).toBe(true)
  })

  test('B7: pinch zoom stays possible and controls opt out of double-tap zoom', async ({ page }) => {
    await page.mount(mountTwoSeries('legend aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.chart).toHaveCSS('touch-action', 'pan-y pinch-zoom')
    await expect(chart.legendItems.first()).toHaveCSS('touch-action', 'manipulation')
    await expect(chart.tableToggle).toHaveCSS('touch-action', 'manipulation')
  })
})

test.describe('repair round: polish and tokens (C1, C2, D1, D2, D5)', () => {
  test('C1: numbers use tabular figures', async ({ page }) => {
    await page.mount(mountTwoSeries('x-axis y-axis show-data-table aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.xTickTexts.first()).toHaveCSS('font-variant-numeric', 'tabular-nums')
    await expect(chart.table.locator('td').first()).toHaveCSS('font-variant-numeric', 'tabular-nums')
    await chart.hoverAt(0.5, 0.1)
    await expect(chart.tooltip).toHaveCSS('font-variant-numeric', 'tabular-nums')
  })

  test('C2: long unbroken text wraps instead of overflowing', async ({ page }) => {
    const long = 'Averyveryveryveryveryveryveryveryveryveryveryverylongwordwithoutanyspace'
    await page.mount(
      `<div style="width: 220px">${mountTwoSeries(`heading="${long}" subheading="${long}" legend legend-title="${long}"`)}</div>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.heading).toHaveCSS('overflow-wrap', 'anywhere')
    await expect(chart.subheading).toHaveCSS('overflow-wrap', 'anywhere')
    await expect(chart.legendTitle).toHaveCSS('overflow-wrap', 'anywhere')
    const host = (await chart.el.boundingBox())!
    const heading = (await chart.heading.boundingBox())!
    expect(heading.x + heading.width).toBeLessThanOrEqual(host.x + host.width + 1)
  })

  test('D1: the tooltip title is bold through the typography token', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await chart.hoverAt(0.5, 0.1)
    await expect(chart.tooltip.locator('.ds-line-chart__tooltip-title')).toHaveCSS('font-weight', '700')
  })

  test('D2: the marker size follows --ds-chart-marker-size', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"', '--ds-chart-marker-size: 16px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const box = (await chart.markers('Revenue').first().boundingBox())!
    expect(box.width).toBeGreaterThan(12)
  })

  test('D5: the swatch size and its drawing follow the swatch tokens', async ({ page }) => {
    await page.mount(mountTwoSeries('legend', '--ds-chart-swatch-width: 40px; --ds-chart-swatch-height: 20px'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const swatch = chart.legendItems.first().locator('svg')
    await expect(swatch).toHaveCSS('width', '40px')
    await expect(swatch).toHaveCSS('height', '20px')
    await expect(swatch).toHaveAttribute('viewBox', '0 0 40 20')
  })
})

test.describe('repair round: scale types, curve and language (E1, E3)', () => {
  const GAPS = [
    {
      name: 'A',
      series: [
        { name: 1, value: 10 },
        { name: 2, value: 20 },
        { name: 10, value: 15 },
      ],
    },
  ]
  const centers = async (chart: DsLineChart) => {
    const xs: number[] = []
    for (let i = 0; i < 3; i++) {
      const box = (await chart.cell('A', i).boundingBox())!
      xs.push(box.x + box.width / 2)
    }
    return xs
  }
  const mountGaps = (scaleType: string) =>
    `<ds-line-chart view="[600,400]" aria-label="Chart" x-scale-type="${scaleType}" data='${JSON.stringify(GAPS)}'></ds-line-chart>`

  test('E1: linear spaces points by value', async ({ page }) => {
    await page.mount(mountGaps('linear'))
    const [a, b, c] = await centers(new DsLineChart(page.locator('ds-line-chart')))
    expect((c - b) / (b - a)).toBeCloseTo(8, 0)
  })

  test('E1: ordinal spaces points evenly', async ({ page }) => {
    await page.mount(mountGaps('ordinal'))
    const [a, b, c] = await centers(new DsLineChart(page.locator('ds-line-chart')))
    expect((c - b) / (b - a)).toBeCloseTo(1, 0)
  })

  test('E1: time parses ISO strings and formats them as dates', async ({ page }) => {
    const data = [
      {
        name: 'A',
        series: [
          { name: '2024-01-01T12:00:00', value: 3 },
          { name: '2024-01-02T12:00:00', value: 5 },
          { name: '2024-03-01T12:00:00', value: 4 },
        ],
      },
    ]
    await page.mount(
      `<ds-line-chart view="[600,400]" x-axis aria-label="Chart" x-scale-type="time" data='${JSON.stringify(data)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await english(page)
    const [a, b, c] = await centers(chart)
    expect((c - b) / (b - a)).toBeGreaterThan(30)
    await expect(chart.cell('A', 0)).toHaveAttribute('aria-label', /Jan.*2024|2024.*Jan/)
    await expect(chart.cell('A', 0)).not.toHaveAttribute('aria-label', /2024-01/)
    const ticks = await chart.xTickTexts.allTextContents()
    expect(ticks.length).toBeGreaterThan(0)
    expect(ticks.join(' ')).not.toContain('2024-')
  })

  test('E1: the curve attribute changes the path commands', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart"'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    const path = () => chart.seriesPath('Revenue').getAttribute('d')
    const linear = await path()
    expect(linear).not.toMatch(/C/)
    await chart.el.evaluate((el: HTMLDsLineChartElement) => (el.curve = 'step'))
    await expect.poll(path).not.toBe(linear)
    await chart.el.evaluate((el: HTMLDsLineChartElement) => (el.curve = 'monotone-x'))
    await expect.poll(path).toMatch(/C/)
  })

  test('E3: de-CH sets the number text in ticks, cell names and tooltip', async ({ page }) => {
    const big = [
      {
        name: 'Revenue',
        series: [
          { name: 1, value: 1000000 },
          { name: 2, value: 2500000 },
        ],
      },
    ]
    await page.mount(
      `<ds-line-chart view="[600,400]" y-axis aria-label="Chart" data='${JSON.stringify(big)}'></ds-line-chart>`,
    )
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await page.evaluate(() => {
      ;(window as any).DesignSystem.config.language = 'de'
      ;(window as any).DesignSystem.config.region = 'CH'
    })
    const [expected, tick] = await page.evaluate(() => [
      new Intl.NumberFormat('de-CH').format(2500000),
      new Intl.NumberFormat('de-CH').format(2000000),
    ])
    await expect(chart.cell('Revenue', 1)).toHaveAttribute('aria-label', new RegExp(expected))
    await chart.hoverPoint('Revenue', 1)
    await expect(chart.tooltip).toContainText(expected)
    expect(await chart.yTickTexts.allTextContents()).toContain(tick)
  })
})

test.describe('repair round: page object (E5)', () => {
  test('E5: the page object finds the thumb hit areas, the legend entries and the table region', async ({ page }) => {
    await page.mount(mountTwoSeries('aria-label="Chart" timeline legend show-data-table'))
    const chart = new DsLineChart(page.locator('ds-line-chart'))
    await expect(chart.timelineHits).toHaveCount(2)
    await expect(chart.timelineHit('start')).toHaveCount(1)
    expect((await chart.timelineHit('end').boundingBox())!.width).toBeGreaterThanOrEqual(24)
    await expect(chart.legendItems).toHaveCount(2)
    await expect(chart.tableRegion).toHaveCount(1)
  })
})
