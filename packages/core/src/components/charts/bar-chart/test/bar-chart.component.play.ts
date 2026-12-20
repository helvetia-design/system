import type { Page } from '@playwright/test'
import { DsBarChart, expect, test } from '@helvetia-design/playwright'

const settle = (page: Page) =>
  page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))

const ITEMS = [
  { name: 'Germany', value: 40 },
  { name: 'USA', value: 100 },
  { name: 'France', value: 20 },
]

const SERIES = [
  {
    name: 'Germany',
    series: [
      { name: '2020', value: 40 },
      { name: '2021', value: 60 },
    ],
  },
  {
    name: 'USA',
    series: [
      { name: '2020', value: 100 },
      { name: '2021', value: 80 },
    ],
  },
  {
    name: 'France',
    series: [
      { name: '2020', value: 20 },
      { name: '2021', value: 30 },
    ],
  },
]

const mount = (attributes = '', items: unknown = ITEMS, style = '') =>
  `<ds-bar-chart aria-label="Population" view="[600,400]" animations="false" ${attributes} style="${style}" data='${JSON.stringify(items)}'></ds-bar-chart>`

const mountSized = (attributes: string, width: string, items: unknown = ITEMS) =>
  `<div id="box" style="width: ${width}"><ds-bar-chart aria-label="Population" animations="false" ${attributes} data='${JSON.stringify(items)}'></ds-bar-chart></div>`

const box = async (chart: DsBarChart, name: string) => (await chart.bar(name).boundingBox())!

const enableChartLogger = (page: Page) =>
  page.evaluate(() => {
    ;(window as any).DesignSystem.config.logger = {
      components: ['bar-chart'],
      custom: true,
      lifecycle: false,
      render: false,
      event: false,
    }
  })

const english = (page: Page) =>
  page.evaluate(() => {
    ;(window as any).DesignSystem.config.language = 'en'
  })

const trackConsole = (page: Page) => {
  const messages: string[] = []
  page.on('console', message => messages.push(message.text()))
  return (...parts: string[]) => messages.filter(text => parts.every(part => text.includes(part))).length
}

test.describe('rendering', () => {
  test('renders with defaults and without errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text())
    })

    await page.mount(`<ds-bar-chart aria-label="Empty"></ds-bar-chart>`)
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.chart).toBeVisible()
    await expect(chart.bars).toHaveCount(0)
    await expect(chart.legend).toHaveCount(0)
    await expect(chart.summary).toHaveText('Keine Daten')
    expect(errors).toEqual([])
  })

  test('draws one upright bar per item, in data order', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.bars).toHaveCount(3)
    const germany = await box(chart, 'Germany')
    const usa = await box(chart, 'USA')
    const france = await box(chart, 'France')
    expect(germany.x).toBeLessThan(usa.x)
    expect(usa.x).toBeLessThan(france.x)
    expect(usa.height).toBeGreaterThan(usa.width)
  })

  test('makes the bar length proportional to the value, from a shared zero line', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    const germany = await box(chart, 'Germany')
    const usa = await box(chart, 'USA')
    expect(germany.height / usa.height).toBeCloseTo(0.4, 1)
    expect(germany.y + germany.height).toBeCloseTo(usa.y + usa.height, 0)
    await expect(chart.yTickTexts.first()).toHaveText('0')
  })

  test('orientation horizontal lays the bars down and swaps the axes', async ({ page }) => {
    await page.mount(mount('orientation="horizontal"'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    const germany = await box(chart, 'Germany')
    const usa = await box(chart, 'USA')
    expect(germany.y).toBeLessThan(usa.y)
    expect(germany.x).toBeCloseTo(usa.x, 0)
    expect(germany.width / usa.width).toBeCloseTo(0.4, 1)
    await expect(chart.yTickTexts).toHaveText(['Germany', 'USA', 'France'])
    await expect(chart.xTickTexts.first()).toHaveText('0')
  })

  test('negative values grow to the other side of the zero line', async ({ page }) => {
    await page.mount(
      mount('round-domains="false"', [
        { name: 'Up', value: 50 },
        { name: 'Down', value: -50 },
      ]),
    )
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    const up = await box(chart, 'Up')
    const down = await box(chart, 'Down')
    expect(down.y).toBeCloseTo(up.y + up.height, 0)
    expect(down.height).toBeCloseTo(up.height, 0)
  })

  test('scale-max sets the end of the value axis', async ({ page }) => {
    await page.mount(mount('scale-max="200"'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.yTickTexts.last()).toHaveText('200')
  })

  test('updates the bars when data changes', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await chart.el.evaluate((el: HTMLDsBarChartElement) => {
      el.data = [{ name: 'Italy', value: 7 }]
    })

    await expect(chart.bars).toHaveCount(1)
    await expect(chart.bar('Italy')).toBeVisible()
  })

  for (const data of ['not json', '{"name":"USA"}', '[{"name":"USA","series":[]}]']) {
    test(`renders an empty chart for invalid data: ${data}`, async ({ page }) => {
      await page.mount(`<ds-bar-chart aria-label="Population" data='${data}'></ds-bar-chart>`)
      const chart = new DsBarChart(page.locator('ds-bar-chart'))

      await expect(chart.chart).toBeVisible()
      await expect(chart.bars).toHaveCount(0)
    })
  }
})

test.describe('axes and labels', () => {
  test('shows category names on the x axis, values and grid lines on the y axis', async ({ page }) => {
    await page.mount(mount('show-grid-lines x-axis-label="Country" y-axis-label="Population"'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.xTickTexts).toHaveText(['Germany', 'USA', 'France'])
    await expect(chart.axisLabels).toHaveText(['Population', 'Country'])
    const lines = await chart.gridLines.count()
    expect(lines).toBeGreaterThan(1)
    const first = chart.gridLines.first()
    expect(await first.evaluate(el => el.getAttribute('y1') === el.getAttribute('y2'))).toBe(true)
  })

  test('grid lines run upright for horizontal bars', async ({ page }) => {
    await page.mount(mount('show-grid-lines orientation="horizontal"'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    const first = chart.gridLines.first()
    await expect(first).toBeAttached()
    expect(await first.evaluate(el => el.getAttribute('x1') === el.getAttribute('x2'))).toBe(true)
  })

  test('x-axis, y-axis and show-grid-lines hide their parts', async ({ page }) => {
    await page.mount(mount('show-grid-lines x-axis="false" y-axis="false"'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.xAxisGroup).toHaveCount(0)
    await expect(chart.yAxisGroup).toHaveCount(0)
    await expect(chart.gridLines).toHaveCount(0)
  })

  test('draws one grid line per value tick by default', async ({ page }) => {
    await page.mount(mount(''))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.yTickTexts.first()).toBeVisible()
    await expect(chart.gridLines).toHaveCount(await chart.yTickTexts.count())
  })

  test('show-grid-lines="false" removes the grid lines and keeps the ticks', async ({ page }) => {
    await page.mount(mount('show-grid-lines="false"'))
    const plain = new DsBarChart(page.locator('ds-bar-chart'))
    await expect(plain.yTickTexts.first()).toBeVisible()
    await expect(plain.gridLines).toHaveCount(0)
  })

  test('show-data-label puts the value inside the bar at its value end', async ({ page }) => {
    await page.mount(mount('show-data-label'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.dataLabels).toHaveText(['40', '100', '20'])
    await expect(chart.dataLabels.nth(1)).toHaveClass(/is-inside/)
    const label = (await chart.dataLabels.nth(1).boundingBox())!
    const usa = await box(chart, 'USA')
    expect(label.y).toBeGreaterThanOrEqual(usa.y)
    expect(label.y + label.height).toBeLessThan(usa.y + usa.height / 2)
    expect(label.x).toBeGreaterThanOrEqual(usa.x)
    expect(label.x + label.width).toBeLessThanOrEqual(usa.x + usa.width)
  })

  test('a data label that does not fit its bar sits past the bar end', async ({ page }) => {
    await page.mount(
      mount('show-data-label', [
        { name: 'Large', value: 1000 },
        { name: 'Small', value: 1 },
      ]),
    )
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.dataLabels.nth(1)).not.toHaveClass(/is-inside/)
    const label = (await chart.dataLabels.nth(1).boundingBox())!
    const small = await box(chart, 'Small')
    expect(label.y + label.height).toBeLessThanOrEqual(small.y + 1)
  })

  test('a data label inside a bar is white on a dark fill and navy on a light fill', async ({ page }) => {
    await page.mount(
      mount(
        `show-data-label custom-colors='[{"name":"Germany","value":"rgb(250, 224, 82)"},{"name":"USA","value":"rgb(0, 13, 110)"}]'`,
      ),
    )
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.dataLabels.nth(0)).toHaveClass(/is-inside/)
    await expect(chart.dataLabels.nth(0)).not.toHaveClass(/is-inverted/)
    await expect(chart.dataLabels.nth(1)).toHaveClass(/is-inverted/)
    await expect(chart.dataLabels.nth(1)).toHaveCSS('fill', 'rgb(255, 255, 255)')
  })

  test('dataLabelFormatting replaces the label and a throwing formatter falls back', async ({ page }) => {
    await page.mount(mount('show-data-label'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await chart.el.evaluate((el: HTMLDsBarChartElement) => {
      el.dataLabelFormatting = value => `${value} m`
    })
    await expect(chart.dataLabels.first()).toHaveText('40 m')

    await chart.el.evaluate((el: HTMLDsBarChartElement) => {
      el.dataLabelFormatting = () => {
        throw new Error('boom')
      }
    })
    await expect(chart.dataLabels.first()).toHaveText('40')
  })

  test('long category names are trimmed on the axis', async ({ page }) => {
    await page.mount(mount('', [{ name: 'United States of America', value: 1 }]))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.xTickTexts.first()).toHaveText('United States o…')
  })
})

test.describe('colors and legend', () => {
  test('the bars of an item list share the first palette color', async ({ page }) => {
    await page.mount(mount('', ITEMS, '--bar-chart-color-1: rgb(1, 2, 3); --bar-chart-color-2: rgb(4, 5, 6)'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    await expect(chart.bar('Germany')).toHaveCSS('fill', 'rgb(1, 2, 3)')
    await expect(chart.bar('USA')).toHaveCSS('fill', 'rgb(1, 2, 3)')
  })

  test('series take the palette colors in order', async ({ page }) => {
    await page.mount(mount('legend', SERIES, '--bar-chart-color-1: rgb(1, 2, 3); --bar-chart-color-2: rgb(4, 5, 6)'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    await expect(chart.seriesBars('Germany')).toHaveCount(2)
    await expect(chart.seriesBars('Germany').first()).toHaveCSS('fill', 'rgb(1, 2, 3)')
    await expect(chart.seriesBars('USA').first()).toHaveCSS('fill', 'rgb(4, 5, 6)')
  })

  test('a scheme preset name sets the colors of the series', async ({ page }) => {
    await page.mount(mount('legend scheme="green"', SERIES))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    await expect(chart.seriesBars('Germany').first()).toHaveCSS('fill', 'rgb(27, 89, 81)')
    await expect(chart.seriesBars('USA').first()).toHaveCSS('fill', 'rgb(148, 227, 212)')
  })

  test('variant grouped puts the bars of a category side by side', async ({ page }) => {
    await page.mount(mount('legend', SERIES))
    const grouped = new DsBarChart(page.locator('ds-bar-chart'))
    const first = (await grouped.seriesBars('Germany').first().boundingBox())!
    const second = (await grouped.seriesBars('USA').first().boundingBox())!
    expect(second.x).toBeCloseTo(first.x + first.width, 0)
  })

  test('variant stacked puts the bars of a category on top of each other', async ({ page }) => {
    await page.mount(mount('legend variant="stacked"', SERIES))
    const stacked = new DsBarChart(page.locator('ds-bar-chart'))
    const bottom = (await stacked.seriesBars('Germany').first().boundingBox())!
    const above = (await stacked.seriesBars('USA').first().boundingBox())!
    expect(above.x).toBeCloseTo(bottom.x, 0)
    expect(above.y + above.height).toBeCloseTo(bottom.y, 0)
  })

  test('scheme replaces the palette and custom-colors wins for its bar', async ({ page }) => {
    await page.mount(
      mount(`scheme='{"domain":["rgb(10, 20, 30)"]}' custom-colors='[{"name":"USA","value":"rgb(200, 0, 0)"}]'`),
    )
    const themed = new DsBarChart(page.locator('ds-bar-chart'))
    await expect(themed.bar('Germany')).toHaveCSS('fill', 'rgb(10, 20, 30)')
    await expect(themed.bar('USA')).toHaveCSS('fill', 'rgb(200, 0, 0)')
  })

  test('legend lists one entry per series with a round swatch and its title', async ({ page }) => {
    await page.mount(mount('legend legend-title="Country"', SERIES))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.legendItems).toHaveText(['Germany', 'USA', 'France'])
    await expect(chart.legendTitle).toHaveText('Country')
    await expect(chart.figure).toHaveClass(/is-legend-below/)
    const swatch = (await chart.swatches.first().boundingBox())!
    expect(swatch.width).toBeCloseTo(swatch.height, 0)
    const [first, second] = [
      (await chart.legendItems.nth(0).boundingBox())!,
      (await chart.legendItems.nth(1).boundingBox())!,
    ]
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height)
    await expect(chart.legend).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })

  test('an item list has one series and shows no legend', async ({ page }) => {
    await page.mount(mount('legend'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.bars).toHaveCount(3)
    await expect(chart.legendItems).toHaveCount(0)
  })

  test('legend-position right puts the legend beside the plot', async ({ page }) => {
    await page.mount(mountSized('legend legend-position="right"', '800px', SERIES))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    const plot = (await chart.plot.boundingBox())!
    const legend = (await chart.legend.boundingBox())!
    expect(legend.x).toBeGreaterThanOrEqual(plot.x + plot.width)
  })

  test('legend hover and focus emit dsActivate and dsDeactivate, a click emits dsSelect', async ({ page }) => {
    await page.mount(mount('legend', SERIES))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const activate = await chart.el.spyOnEvent('dsActivate')
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')
    const select = await chart.el.spyOnEvent('dsSelect')

    await chart.legendItem('USA').hover()
    await expect(activate).toHaveReceivedEventDetail({ value: { name: 'USA' }, entries: [{ name: 'USA' }] })
    await expect(chart.seriesBars('USA').first()).toHaveClass(/is-active/)
    await expect(chart.seriesBars('Germany').first()).toHaveClass(/is-inactive/)

    await page.mouse.move(0, 0)
    await expect(deactivate).toHaveReceivedEventDetail({ value: { name: 'USA' }, entries: [] })

    await chart.legendItem('France').click()
    await expect(select).toHaveReceivedEventDetail({ source: 'legend', name: 'France' })
  })

  test('a bar from activeEntries stays active when the pointer leaves its legend entry', async ({ page }) => {
    await page.mount(mount(`legend active-entries='[{"name":"USA"}]'`, SERIES))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    await expect(chart.seriesBars('USA').first()).toHaveClass(/is-active/)

    await chart.legendItem('USA').hover()
    await page.mouse.move(0, 0)

    await expect(chart.seriesBars('USA').first()).toHaveClass(/is-active/)
    await expect(chart.seriesBars('Germany').first()).toHaveClass(/is-inactive/)
  })

  test('active-entries marks bars active and the rest inactive', async ({ page }) => {
    await page.mount(mount(`active-entries='[{"name":"France"}]'`))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.bar('France')).toHaveClass(/is-active/)
    await expect(chart.bar('USA')).toHaveClass(/is-inactive/)
  })
})

test.describe('pointer and tooltip', () => {
  test('hover shows the tooltip with name and value, leaving hides it', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const activate = await chart.el.spyOnEvent('dsActivate')

    await chart.hoverBar('USA')
    await expect(chart.tooltip).toBeVisible()
    await expect(chart.tooltip).toContainText('USA')
    await expect(chart.tooltip).toContainText('100')
    await expect(chart.bar('USA')).toHaveClass(/is-active/)
    await expect(activate).toHaveReceivedEventDetail({
      value: { name: 'USA', value: 100 },
      entries: [{ name: 'USA', value: 100 }],
    })

    await page.mouse.move(5, 700)
    await expect(chart.tooltip).toBeHidden()
    await expect(chart.bar('USA')).not.toHaveClass(/is-active/)
  })

  test('the whole band above a short bar is a pointer target', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    const france = await box(chart, 'France')
    await page.mouse.move(france.x + france.width / 2, france.y - 100)
    await expect(chart.tooltip).toContainText('France')
  })

  test('moving to the next bar swaps the tooltip content', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await chart.hoverBar('Germany')
    await expect(chart.tooltip).toContainText('Germany')
    await chart.hoverBar('USA')
    await expect(chart.tooltip).toContainText('USA')
    await expect(chart.tooltip).not.toContainText('Germany')
  })

  test('tooltip-disabled suppresses the tooltip and keeps the highlight', async ({ page }) => {
    await page.mount(mount('tooltip-disabled'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await chart.hoverBar('USA')
    await settle(page)
    await expect(chart.bar('USA')).toHaveClass(/is-active/)
    await expect(chart.tooltip).toBeHidden()
  })

  test('a click emits dsSelect with the bar', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')

    await chart.clickBar('Germany')

    await expect(select).toHaveReceivedEventTimes(1)
    await expect(select).toHaveReceivedEventDetail({ source: 'bar', name: 'Germany', value: 40 })
  })

  test('the pointer picks a thin bar itself, not the neighbour whose target covers it', async ({ page }) => {
    const items = Array.from({ length: 40 }, (_, index) => ({ name: `R${index}`, value: index + 1 }))
    await page.mount(mount('', items))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')
    const target = await box(chart, 'R10')
    const x = target.x + target.width - 0.5
    const y = target.y + target.height / 2

    await page.mouse.move(x, y)
    await expect(chart.bar('R10')).toHaveClass(/is-active/)
    await page.mouse.click(x, y)

    await expect(select).toHaveReceivedEventTimes(1)
    await expect(select).toHaveReceivedEventDetail({ source: 'bar', name: 'R10', value: 11 })
  })

  test('the pointer picks a thin horizontal bar itself, not the neighbour whose target covers it', async ({ page }) => {
    const items = Array.from({ length: 40 }, (_, index) => ({ name: `R${index}`, value: index + 1 }))
    await page.mount(mount('orientation="horizontal"', items))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')
    const target = await box(chart, 'R10')
    const x = target.x + target.width / 2
    const y = target.y + target.height - 0.5

    await page.mouse.move(x, y)
    await expect(chart.bar('R10')).toHaveClass(/is-active/)
    await page.mouse.click(x, y)

    await expect(select).toHaveReceivedEventTimes(1)
    await expect(select).toHaveReceivedEventDetail({ source: 'bar', name: 'R10', value: 11 })
  })

  test('tooltipFormatting replaces the content as text and survives a throw', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await chart.el.evaluate((el: HTMLDsBarChartElement) => {
      el.tooltipFormatting = context => `<b>${context.name}</b>\n${context.formattedValue} million`
    })
    await chart.hoverBar('USA')
    await expect(chart.tooltip).toContainText('<b>USA</b>')
    await expect(chart.tooltip).toContainText('100 million')
    await expect(chart.tooltip.locator('b')).toHaveCount(0)

    await chart.el.evaluate((el: HTMLDsBarChartElement) => {
      el.tooltipFormatting = () => {
        throw new Error('boom')
      }
    })
    await chart.hoverBar('Germany')
    await expect(chart.tooltip).toContainText('Germany')
    await expect(chart.tooltip).toContainText('40')
  })

  test('the tooltip of a focused bar follows page scroll', async ({ page }) => {
    await page.mount(`<div style="height: 600px"></div>${mount()}<div style="height: 1500px"></div>`)
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await chart.cell('USA').focus()
    await expect(chart.tooltip).toBeVisible()
    const offset = async () => (await chart.tooltip.boundingBox())!.y - (await chart.cell('USA').boundingBox())!.y
    const before = await offset()
    const cellBefore = (await chart.cell('USA').boundingBox())!.y
    await page.mouse.wheel(0, 200)

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    await expect.poll(async () => (await chart.cell('USA').boundingBox())!.y).toBeLessThan(cellBefore)
    await expect.poll(async () => Math.abs((await offset()) - before)).toBeLessThan(3)
  })
})

test.describe('touch', () => {
  test('a tap shows the tooltip and emits dsSelect, a tap outside hides it', { tag: '@touch' }, async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')

    await chart.tapBar('USA')

    await expect(chart.tooltip).toBeVisible()
    await expect(chart.tooltip).toContainText('USA')
    await expect(select).toHaveReceivedEventDetail({ source: 'bar', name: 'USA', value: 100 })

    await page.touchscreen.tap(10, 700)
    await expect(chart.tooltip).toBeHidden()
  })

  test('a tap on a legend entry highlights its series and selects it', { tag: '@touch' }, async ({ page }) => {
    await page.mount(mount('legend', SERIES))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')

    await chart.legendItem('France').tap()

    await expect(select).toHaveReceivedEventDetail({ source: 'legend', name: 'France' })
    await expect(chart.seriesBars('USA').first()).toHaveClass(/is-inactive/)
  })
})

test.describe('keyboard', () => {
  test('the bars are one Tab stop and arrow keys move between them', async ({ page }) => {
    await page.mount(`<button id="before">before</button>${mount()}<button id="after">after</button>`)
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await page.locator('#before').focus()
    await page.keyboard.press('Tab')
    await expect(chart.cell('Germany')).toBeFocused()
    await expect(chart.focusRing).toBeVisible()
    await expect(chart.tooltip).toContainText('Germany')

    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('USA')).toBeFocused()
    await expect(chart.tooltip).toContainText('USA')
    await page.keyboard.press('ArrowLeft')
    await expect(chart.cell('Germany')).toBeFocused()
    await page.keyboard.press('End')
    await expect(chart.cell('France')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('France')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(chart.cell('Germany')).toBeFocused()

    await page.keyboard.press('Tab')
    await expect(chart.tableToggle).toBeFocused()
  })

  test('Up and Down move between horizontal bars', async ({ page }) => {
    await page.mount(mount('orientation="horizontal"'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await chart.cell('Germany').focus()
    await page.keyboard.press('ArrowDown')
    await expect(chart.cell('USA')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(chart.cell('Germany')).toBeFocused()
  })

  test('Enter and Space emit dsSelect for the focused bar', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const select = await chart.el.spyOnEvent('dsSelect')

    await chart.cell('USA').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press(' ')

    await expect(select).toHaveReceivedEventTimes(2)
    await expect(select).toHaveReceivedEventDetail({ source: 'bar', name: 'USA', value: 100 })
  })

  test('Escape hides the tooltip and still reaches the page', async ({ page }) => {
    await page.mount(mount())
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    await page.evaluate(() => {
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape') document.body.dataset['escape'] = 'yes'
      })
    })

    await chart.cell('USA').focus()
    await expect(chart.tooltip).toBeVisible()
    await page.keyboard.press('Escape')

    await expect(chart.tooltip).toBeHidden()
    await expect(page.locator('body')).toHaveAttribute('data-escape', 'yes')
    await expect(chart.cell('USA')).toBeFocused()
  })

  test('focus highlights the bar and blur releases it', async ({ page }) => {
    await page.mount(`${mount()}<button id="after">after</button>`)
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')

    await chart.cell('USA').focus()
    await expect(chart.bar('USA')).toHaveClass(/is-active/)

    await page.locator('#after').focus()
    await expect(chart.bar('USA')).not.toHaveClass(/is-active/)
    await expect(deactivate).toHaveReceivedEventTimes(1)
    await expect(chart.tooltip).toBeHidden()
  })
})

test.describe('data table', () => {
  test('the toggle opens a table with one row per bar', async ({ page }) => {
    await page.mount(mount('x-axis-label="Country" y-axis-label="Inhabitants"'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.table).toHaveCount(0)
    await chart.tableToggle.click()

    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(chart.table.locator('caption')).toHaveText('Population, Country, Inhabitants')
    await expect(chart.table.locator('thead th')).toHaveText(['Country', 'Inhabitants'])
    await expect(chart.table.locator('tbody tr')).toHaveCount(3)
    await expect(chart.table.locator('tbody tr').nth(1)).toHaveText('USA100')
  })

  test('show-data-table renders the table open', async ({ page }) => {
    await page.mount(mount('show-data-table'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect(chart.table).toBeVisible()
  })
})

test.describe('size', () => {
  test('follows the width of its container', async ({ page }) => {
    await page.mount(mountSized('', '700px'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect.poll(async () => (await chart.chart.boundingBox())!.width).toBeCloseTo(700, 0)
    const wide = (await box(chart, 'USA')).x

    await page.locator('#box').evaluate(element => (element.style.width = '400px'))
    await expect.poll(async () => (await chart.chart.boundingBox())!.width).toBeCloseTo(400, 0)
    await expect.poll(async () => (await box(chart, 'USA')).x).toBeLessThan(wide)
  })

  test('view fixes the size', async ({ page }) => {
    await page.mount(mount())
    const fixed = new DsBarChart(page.locator('ds-bar-chart'))
    const fixedBox = (await fixed.chart.boundingBox())!
    expect(fixedBox.width).toBeCloseTo(600, 0)
    expect(fixedBox.height).toBeCloseTo(400, 0)
  })

  test('--bar-chart-height sets the height without a view', async ({ page }) => {
    await page.mount(
      `<div style="width: 500px"><ds-bar-chart aria-label="Population" style="--bar-chart-height: 300px" data='${JSON.stringify(ITEMS)}'></ds-bar-chart></div>`,
    )
    const fluid = new DsBarChart(page.locator('ds-bar-chart'))
    await expect.poll(async () => (await fluid.plot.boundingBox())!.height).toBeCloseTo(300, 0)
  })

  test('the bars take two thirds of their band by default', async ({ page }) => {
    await page.mount(mount('', ITEMS, '--bar-chart-bar-max-size: 1000px'))
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const germany = await box(chart, 'Germany')
    const usa = await box(chart, 'USA')
    expect(usa.x - (germany.x + germany.width)).toBeCloseTo(germany.width / 2, 0)
  })

  test('caps the bar thickness at --bar-chart-bar-max-size', async ({ page }) => {
    await page.mount(mount('', ITEMS, '--bar-chart-bar-max-size: 30px'))
    const capped = new DsBarChart(page.locator('ds-bar-chart'))
    expect((await box(capped, 'USA')).width).toBeCloseTo(30, 0)
  })

  test('takes the share of the band from --bar-chart-bar-ratio, including the whole band', async ({ page }) => {
    await page.mount(mount('', ITEMS, '--bar-chart-bar-max-size: 1000px; --bar-chart-bar-ratio: 1'))
    const tight = new DsBarChart(page.locator('ds-bar-chart'))
    const germany = await box(tight, 'Germany')
    const usa = await box(tight, 'USA')
    expect(usa.x).toBeCloseTo(germany.x + germany.width, 0)
  })

  test('category labels do not overlap at 320px', async ({ page }) => {
    const items = ['Switzerland', 'Liechtenstein', 'Germany', 'Austria', 'Netherlands', 'Luxembourg'].map(
      (name, index) => ({ name, value: index + 1 }),
    )
    await page.mount(
      `<div style="width: 320px"><ds-bar-chart aria-label="Population" rotate-x-axis-ticks="false" data='${JSON.stringify(items)}'></ds-bar-chart></div>`,
    )
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    await expect.poll(async () => (await chart.chart.boundingBox())!.width).toBeCloseTo(320, 0)
    await settle(page)

    const boxes = await chart.xTickTexts.evaluateAll(elements =>
      elements.map(element => element.getBoundingClientRect()).map(rect => ({ left: rect.left, right: rect.right })),
    )
    expect(boxes.length).toBeGreaterThan(0)
    for (let index = 1; index < boxes.length; index++) {
      expect(boxes[index].left).toBeGreaterThanOrEqual(boxes[index - 1].right)
    }
  })
})

test.describe('dev warnings', () => {
  const sameNames = [
    { name: 'A', value: 10 },
    { name: 'A', value: 30 },
    { name: 'B', value: 20 },
  ]

  test('items with the same name keep their own bars and warn once', async ({ page }) => {
    const count = trackConsole(page)
    await page.mount(`<ds-bar-chart view="[600,400]" aria-label="Population" show-data-table></ds-bar-chart>`)
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    await english(page)
    await enableChartLogger(page)
    await chart.el.evaluate((el: HTMLDsBarChartElement, data) => (el.data = data), sameNames)

    await expect(chart.bars).toHaveCount(3)
    await expect(chart.cells).toHaveCount(3)
    await expect(chart.cells.nth(0)).toHaveAttribute('aria-label', 'A, 10')
    await expect(chart.cells.nth(1)).toHaveAttribute('aria-label', 'A, 30')
    await expect(chart.table.locator('tbody tr')).toHaveCount(3)
    await expect.poll(() => count('[bar-chart]', 'more than one item')).toBe(1)
  })

  test('warns above 50 bars', async ({ page }) => {
    const count = trackConsole(page)
    await page.mount(`<ds-bar-chart aria-label="Population" view="[600,400]"></ds-bar-chart>`)
    const chart = new DsBarChart(page.locator('ds-bar-chart'))
    const bars = (length: number) =>
      chart.el.evaluate(
        (el: HTMLDsBarChartElement, size: number) =>
          (el.data = Array.from({ length: size }, (_, index) => ({ name: `Bar ${index}`, value: index + 1 }))),
        length,
      )

    await bars(50)
    await settle(page)
    expect(count('[ds-bar-chart]', 'bars')).toBe(0)

    await bars(51)
    await expect.poll(() => count('[ds-bar-chart]', 'bars')).toBe(1)
  })

  test('a chart without an accessible name warns, and a re-render does not warn again', async ({ page }) => {
    const count = trackConsole(page)
    await page.mount(
      `<ds-bar-chart view="[600,400]" animations="false" data='${JSON.stringify(ITEMS)}'></ds-bar-chart>`,
    )
    const chart = new DsBarChart(page.locator('ds-bar-chart'))

    await expect.poll(() => count('[ds-bar-chart]', 'accessible name')).toBe(1)
    await chart.el.evaluate(el => el.setAttribute('show-grid-lines', 'true'))
    await expect(chart.gridLines.first()).toBeAttached()
    expect(count('[ds-bar-chart]', 'accessible name')).toBe(1)
  })

  test('a chart with series data and no legend warns that the series differ by color only', async ({ page }) => {
    const count = trackConsole(page)
    await page.mount(`<ds-bar-chart aria-label="Empty"></ds-bar-chart>`)
    await enableChartLogger(page)
    await page.evaluate(
      html => document.body.insertAdjacentHTML('beforeend', html),
      mount('', SERIES).replace('aria-label="Population"', 'aria-label="Population" id="late"'),
    )
    await expect(page.locator('#late')).toBeAttached()

    await expect.poll(() => count('[bar-chart]', 'differ by color only')).toBe(1)
  })
})

test.describe('webfont timing', () => {
  test('re-measures the labels when a late webfont arrives', async ({ page }) => {
    let release!: () => void
    const held = new Promise<void>(resolve => (release = resolve))
    const fontRequests: string[] = []
    await page.route('**/*.woff2', async route => {
      fontRequests.push(route.request().url())
      await held
      await route.continue()
    })
    const markup = mount()
    const mounted = page.mount(`<div id="early">${markup}</div>`)
    await expect.poll(() => fontRequests.length, { timeout: 10000 }).toBeGreaterThan(0)
    await page.locator('#early ds-bar-chart .ds-bar-chart__tick-text').first().waitFor({ state: 'attached' })

    const layout = (selector: string) =>
      page.locator(selector).evaluate(host => {
        const root = host.querySelector('ds-bar-chart')!.shadowRoot!
        const plot = root.querySelector('svg > g')!.getAttribute('transform')
        const ticks = Array.from(root.querySelectorAll('.ds-bar-chart__tick-text'), text => text.getAttribute('x'))
        return JSON.stringify({ plot, ticks })
      })

    release()
    await mounted
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(html => document.body.insertAdjacentHTML('beforeend', `<div id="late">${html}</div>`), markup)
    await settle(page)
    const expected = await layout('#late')
    await expect.poll(() => layout('#early')).toBe(expected)
  })
})
