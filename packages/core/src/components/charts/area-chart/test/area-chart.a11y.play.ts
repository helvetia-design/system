import type { Locator, Page } from '@playwright/test'
import { DsAreaChart, E2ELocator, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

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

const LONG_SERIES = ['S1', 'S2'].map((name, index) => ({
  name,
  series: Array.from({ length: 25 }, (_, i) => ({ name: i + 1, value: (index + 1) * i })),
}))

const RAGGED = [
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
      { name: 3, value: 18 },
    ],
  },
]

const NEGATIVE = [
  {
    name: 'Net',
    series: [
      { name: 1, value: -10 },
      { name: 2, value: 25 },
      { name: 3, value: -5 },
    ],
  },
]

const ORDINAL = [
  {
    name: 'Revenue',
    series: [
      { name: 'Q1', value: 10 },
      { name: 'Q2', value: 30 },
      { name: 'Q3', value: 20 },
    ],
  },
]

const MANY_SERIES = Array.from({ length: 9 }, (_, index) => ({
  name: `Series ${index + 1}`,
  series: [
    { name: 1, value: 10 + index * 3 },
    { name: 2, value: 20 + index * 2 },
    { name: 3, value: 15 + index * 4 },
  ],
}))

const mount = (attributes: string, results: unknown = TWO_SERIES, width = '600px') =>
  `<div style="width: ${width}"><ds-area-chart ${attributes} style="--area-chart-height: 360px" data='${JSON.stringify(results)}'></ds-area-chart></div>`

const english = (page: Page) =>
  page.evaluate(() => {
    ;(window as unknown as { DesignSystem: { config: { language: string } } }).DesignSystem.config.language = 'en'
  })

const chartOf = (page: { locator: (selector: string) => E2ELocator }) => new DsAreaChart(page.locator('ds-area-chart'))

const systemColor = (page: Page, keyword: 'CanvasText' | 'Highlight' | 'Canvas') =>
  page.evaluate(name => {
    const probe = document.createElement('div')
    probe.style.color = name
    document.body.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }, keyword)

/** WCAG contrast of each area against the background, with the fill opacity mixed into the fill color. */
const areaContrasts = (areas: Locator, background: string): Promise<number[]> =>
  areas.evaluateAll((paths, bg) => {
    const parse = (css: string) => {
      const match = css.match(/rgba?\(([^)]+)\)/)
      if (!match) return null
      const [r, g, b, a = '1'] = match[1]
        .split(/[ ,/]+/)
        .filter(Boolean)
        .map(Number)
      return { r, g, b, a }
    }
    const luminance = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const channel = (value: number) => {
        const c = value / 255
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    }
    const backdrop = parse(bg)!
    return paths.map(path => {
      const fill = parse(getComputedStyle(path).fill)!
      const opacity = parseFloat(getComputedStyle(path).fillOpacity)
      const mixed = {
        r: fill.r * opacity + backdrop.r * (1 - opacity),
        g: fill.g * opacity + backdrop.g * (1 - opacity),
        b: fill.b * opacity + backdrop.b * (1 - opacity),
      }
      const [hi, lo] = [luminance(mixed), luminance(backdrop)].sort((a, b) => b - a)
      return (hi + 0.05) / (lo + 0.05)
    })
  }, background)

test.describe('axe scans', () => {
  test('default with aria-label', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs"'))
    await a11y('ds-area-chart')
  })

  test('without any name (fallback name)', async ({ page, a11y }) => {
    await page.mount(mount(''))
    await a11y('ds-area-chart')
  })

  test('empty results', async ({ page, a11y }) => {
    await page.mount(`<ds-area-chart aria-label="Revenue"></ds-area-chart>`)
    await a11y('ds-area-chart')
  })

  test('ordinal x scale', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue"', ORDINAL))
    await a11y('ds-area-chart')
  })

  test('negative values with axes and grid lines', async ({ page, a11y }) => {
    await page.mount(
      mount('aria-label="Net" x-axis-label="Year" y-axis-label="Amount" show-grid-lines legend', NEGATIVE),
    )
    await a11y('ds-area-chart')
  })

  test('legend below', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" legend'))
    await a11y('ds-area-chart')
  })

  test('legend right with title', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" legend legend-title="Country" legend-position="right"'))
    await a11y('ds-area-chart')
  })

  test('heading and subheading name the chart', async ({ page, a11y }) => {
    await page.mount(mount('heading="Revenue and costs" subheading="2020 to 2022" legend'))
    await a11y('ds-area-chart')
  })

  test('timeline at full extent', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" timeline'))
    await a11y('ds-area-chart')
  })

  test('timeline with a narrowed range and the reset button', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" timeline legend'))
    const chart = chartOf(page)
    await chart.timelineHandle('start').focus()
    await page.keyboard.press('ArrowRight')
    await expect(chart.resetZoom).toBeVisible()
    await a11y('ds-area-chart')
  })

  test('data table open through the toggle', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" legend'))
    const chart = chartOf(page)
    await chart.tableToggle.click()
    await expect(chart.table).toBeVisible()
    await a11y('ds-area-chart')
  })

  test('data table open from the start with a ragged series', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue" show-data-table', RAGGED))
    await expect(chartOf(page).table).toBeVisible()
    await a11y('ds-area-chart')
  })

  test('many series (nine) with legend', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Many series" legend', MANY_SERIES))
    await a11y('ds-area-chart')
  })

  test('tooltip visible through keyboard focus', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.tooltip).toBeVisible()
    await a11y('ds-area-chart')
  })

  test('reference lines with the data table open', async ({ page, a11y }) => {
    await page.mount(
      mount(`aria-label="Revenue" reference-lines='[{"name":"Target","value":25}]' show-data-table`, TWO_SERIES),
    )
    await a11y('ds-area-chart')
  })
})

test.describe('semantics and ARIA', () => {
  test('the figure is named from aria-label and described by the summary', async ({ page }) => {
    await page.mount(mount('aria-label="Revenue and costs"'))
    const chart = chartOf(page)
    await expect(chart.figure).toHaveAttribute('aria-label', 'Revenue and costs')
    const describedBy = await chart.figure.evaluate(el => el.getAttribute('aria-describedby'))
    expect(describedBy).toBeTruthy()
    await expect(chart.el.locator(`[id="${describedBy}"]`)).toHaveText(/\S/)
    await expect(chart.summary).toHaveText(/\S/)
  })

  test('the summary names the series count and the x range', async ({ page }) => {
    await page.mount(mount('aria-label="Revenue and costs"'))
    await english(page)
    await expect(chartOf(page).summary).toHaveText(/^Area chart with 2 series\. X axis from 1 to 3\./)
  })

  test('the heading names the figure when there is no aria-label', async ({ page }) => {
    await page.mount(mount('heading="Revenue and costs"'))
    const chart = chartOf(page)
    await expect(chart.heading).toHaveText('Revenue and costs')
    await expect(chart.figure).toHaveAccessibleName('Revenue and costs')
  })

  test('without a name the figure falls back to a generated name', async ({ page }) => {
    await page.mount(mount(''))
    await english(page)
    await expect(chartOf(page).figure).toHaveAccessibleName('Area chart')
  })

  test('the svg is role none and has no native title or desc', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await expect(chart.chart).toHaveAttribute('role', 'none')
    await expect(chart.el.locator('svg[part="chart"] title, svg[part="chart"] desc')).toHaveCount(0)
  })

  test('axes, areas and hover layers are hidden from the accessibility tree', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" reference-lines=\'[{"name":"Target","value":25}]\''))
    const chart = chartOf(page)
    const hidden = (locator: Locator) => locator.first().evaluate(el => !!el.closest('[aria-hidden="true"]'))
    expect(await hidden(chart.xAxisGroup), 'x axis').toBe(true)
    expect(await hidden(chart.yAxisGroup), 'y axis').toBe(true)
    expect(await hidden(chart.areas), 'area').toBe(true)
    expect(await hidden(chart.refLines), 'reference line').toBe(true)
    await expect(chart.tooltip).toHaveAttribute('aria-hidden', 'true')
  })

  test('grid structure: name, hint, row and column counts', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"', RAGGED))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.grid).toHaveAttribute('aria-label', /Chart.*data points/)
    await expect(chart.grid).toHaveAttribute('aria-rowcount', '2')
    const hint = await chart.grid.evaluate(el => el.getAttribute('aria-describedby'))
    expect(hint).toBeTruthy()
    await expect(chart.el.locator(`[id="${hint}"]`)).toHaveText(/arrow keys/i)
    await expect(chart.el.locator('[role="row"]')).toHaveCount(2)
    await expect(chart.el.locator('[role="row"]').nth(0)).toHaveAttribute('aria-rowindex', '1')
    await expect(chart.el.locator('[role="row"]').nth(1)).toHaveAttribute('aria-rowindex', '2')
    await expect(chart.cell('Revenue', 0)).toHaveAttribute('aria-colindex', '2')
    await expect(chart.cell('Revenue', 2)).toHaveAttribute('aria-colindex', '4')
    await expect(chart.cell('Costs', 1)).toHaveAttribute('aria-colindex', '4')
  })

  test('every gridcell has a name with series, x and value', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.cell('Revenue', 1)).toHaveAccessibleName(/Revenue.*2.*30/)
    await expect(chart.cell('Costs', 2)).toHaveAccessibleName(/Costs.*3.*18/)
  })

  test('gridcells carry no aria-selected and legend buttons no aria-pressed', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend'))
    const chart = chartOf(page)
    await expect(chart.el.locator('[role="gridcell"][aria-selected]')).toHaveCount(0)
    await expect(chart.el.locator('[part="legend-item"][aria-pressed]')).toHaveCount(0)
  })

  test('exactly one cell is a tab stop, also after the data changes', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await expect(chart.el.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
    await page.locator('ds-area-chart').evaluate((el: HTMLElement & { data: unknown }) => {
      const current = typeof el.data === 'string' ? JSON.parse(el.data) : el.data
      el.data = (current as unknown[]).slice(0, 1)
    })
    await expect(chart.el.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
    await expect(chart.grid).toHaveAttribute('aria-rowcount', '1')
  })

  test('the roving tabindex follows focus', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 1)).toHaveAttribute('tabindex', '0')
    await expect(chart.cell('Revenue', 0)).toHaveAttribute('tabindex', '-1')
  })

  test('empty results offer nothing focusable and say no data', async ({ page }) => {
    await page.mount(`<ds-area-chart aria-label="Chart"></ds-area-chart>`)
    await english(page)
    const chart = chartOf(page)
    await expect(chart.grid).toHaveCount(0)
    await expect(chart.tableToggle).toHaveCount(0)
    await expect(chart.summary).toContainText('No data')
  })

  test('the legend is a named list of native buttons with the series name as text', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend'))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.legendList).toHaveAttribute('aria-label', 'Legend')
    await expect(chart.legendItems).toHaveCount(2)
    for (const name of ['Revenue', 'Costs']) {
      await expect(chart.legendItem(name)).toHaveJSProperty('tagName', 'BUTTON')
      await expect(chart.legendItem(name)).toHaveAccessibleName(name)
    }
  })

  test('the timeline is a named group with two sliders that carry value and valuetext', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline'))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.timeline).toHaveAttribute('role', 'group')
    await expect(chart.timeline).toHaveAttribute('aria-label', 'Time range')
    const start = chart.timelineHandle('start')
    const end = chart.timelineHandle('end')
    await expect(start).toHaveAttribute('role', 'slider')
    await expect(start).toHaveAccessibleName('Range start')
    await expect(end).toHaveAccessibleName('Range end')
    await expect(start).toHaveAttribute('aria-valuetext', /\S/)
    await expect(start).toHaveAttribute('aria-valuenow', '1')
    await expect(end).toHaveAttribute('aria-valuenow', '3')
  })

  test('thumb aria values update on every step and the bounds follow the other thumb', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
    const chart = chartOf(page)
    const start = chart.timelineHandle('start')
    const end = chart.timelineHandle('end')
    await start.focus()
    const before = Number(await start.evaluate(el => el.getAttribute('aria-valuenow')))
    const textBefore = await start.evaluate(el => el.getAttribute('aria-valuetext'))
    await page.keyboard.press('ArrowRight')
    await expect(start).not.toHaveAttribute('aria-valuenow', String(before))
    expect(Number(await start.evaluate(el => el.getAttribute('aria-valuenow')))).toBeGreaterThan(before)
    expect(await start.evaluate(el => el.getAttribute('aria-valuetext'))).not.toBe(textBefore)
    await expect(end).toHaveAttribute('aria-valuemin', (await start.evaluate(el => el.getAttribute('aria-valuenow')))!)
    await expect(start).toHaveAttribute('aria-valuemax', (await end.evaluate(el => el.getAttribute('aria-valuenow')))!)
  })

  test('the table toggle switches aria-expanded and controls the table container', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(chart.tableToggle).toHaveText('Data table')
    const controls = await chart.tableToggle.evaluate(el => el.getAttribute('aria-controls'))
    expect(controls).toBeTruthy()
    await expect(chart.table).toHaveCount(0)

    await chart.tableToggle.click()
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(chart.el.locator(`[id="${controls}"] table`)).toBeVisible()

    await chart.tableToggle.click()
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(chart.table).toHaveCount(0)
  })

  test('data table: caption, column and row headers, "No value" for gaps', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" show-data-table', RAGGED))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.table.locator('caption')).toContainText('Chart')
    await expect(chart.table.locator('th[scope="col"]')).toHaveText(['Revenue', 'Costs'])
    await expect(chart.table.locator('th[scope="row"]')).toHaveCount(3)
    await expect(chart.table.locator('tbody tr').nth(1).locator('td').nth(1)).toHaveText('No value')
  })

  test('data table rows follow the brush range', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline show-data-table', LONG_SERIES))
    const chart = chartOf(page)
    const full = await chart.table.locator('tbody tr').count()
    await chart.timelineHandle('start').focus()
    for (let i = 2; i <= 4; i++) {
      await page.keyboard.press('ArrowRight')
      await expect(chart.timelineHandle('start')).toHaveAttribute('aria-valuenow', String(i))
    }
    await expect(chart.table.locator('tbody tr')).toHaveCount(full - 3)
  })

  test('a brush commit is announced once in the polite live region', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.liveRegion).toHaveAttribute('aria-live', 'polite')
    await expect(chart.liveRegion).toBeEmpty()
    await chart.timelineHandle('start').focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(chart.liveRegion).toHaveText(/Showing .* to /, { timeout: 3000 })
  })

  test('navigating the grid does not write to the live region', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    await expect(chart.liveRegion).toBeEmpty()
  })

  test('new results do not announce anything', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.locator('ds-area-chart').evaluate((el: HTMLElement & { data: unknown }) => {
      el.data = [
        {
          name: 'Other',
          series: [
            { name: 1, value: 1 },
            { name: 2, value: 2 },
          ],
        },
      ]
    })
    await expect(chart.cell('Other', 0)).toBeVisible()
    await expect(chart.liveRegion).toBeEmpty()
  })
})

test.describe('keyboard', () => {
  test('nothing receives focus on load', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend timeline'))
    const focused = await page.evaluate(() => document.activeElement?.tagName)
    expect(focused).toBe('BODY')
  })

  test('arrow keys move along the series and across series, without wrapping', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.cell('Revenue', 0)).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(chart.cell('Revenue', 0)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 2)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 2)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(chart.cell('Costs', 2)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(chart.cell('Costs', 2)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(chart.cell('Revenue', 2)).toBeFocused()
  })

  test('Home, End, Ctrl+Home and Ctrl+End jump within the series and the grid', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"', LONG_SERIES, '900px'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('End')
    await expect(chart.cell('S1', 24)).toBeFocused()
    await page.keyboard.press('Home')
    await expect(chart.cell('S1', 0)).toBeFocused()
    await page.keyboard.press('Control+End')
    await expect(chart.cell('S2', 24)).toBeFocused()
    await page.keyboard.press('Control+Home')
    await expect(chart.cell('S1', 0)).toBeFocused()
  })

  test('PageDown and PageUp jump by about ten points', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"', LONG_SERIES, '900px'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('PageDown')
    await expect(chart.cell('S1', 10)).toBeFocused()
    await page.keyboard.press('PageDown')
    await page.keyboard.press('PageDown')
    await expect(chart.cell('S1', 24)).toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(chart.cell('S1', 14)).toBeFocused()
  })

  test('Enter and Space emit dsSelect like a click and keep focus', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    const select = await chart.el.spyOnEvent('dsSelect')
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await expect(select).toHaveReceivedEventTimes(2)
    await expect(select).toHaveReceivedEventDetail({ source: 'point', series: 'Revenue', name: 2, value: 30 })
    await expect(chart.cell('Revenue', 1)).toBeFocused()
  })

  test('arrow keys only move focus and highlight, they select nothing (3.2.1)', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    const select = await chart.el.spyOnEvent('dsSelect')
    const url = page.url()
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    await expect(select).toHaveReceivedEventTimes(0)
    expect(page.url()).toBe(url)
  })

  test('Escape hides the tooltip, keeps focus, and an arrow key shows it again', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.tooltip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
    await expect(chart.cell('Revenue', 0)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(chart.tooltip).toBeVisible()
  })

  test('Tab leaves the grid and Shift+Tab comes back to the remembered cell, no trap', async ({ page }) => {
    await page.mount(
      `<button id="before">before</button>${mount('aria-label="Chart"')}<button id="after">after</button>`,
    )
    const chart = chartOf(page)
    await page.locator('#before').focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 1)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(chart.tableToggle).toBeFocused()
    await expect(chart.tooltip).toBeHidden()
    await page.keyboard.press('Tab')
    await expect(page.locator('#after')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(chart.tableToggle).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(chart.cell('Revenue', 1)).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(page.locator('#before')).toBeFocused()
  })

  test('the legend walks its entries and highlights the focused series', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend'))
    const chart = chartOf(page)
    const activate = await chart.el.spyOnEvent('dsActivate')
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')
    await chart.legendItem('Revenue').focus()
    await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-active/)
    await expect(activate).toHaveReceivedEventTimes(1)
    await page.keyboard.press('Tab')
    await expect(chart.legendItem('Costs')).toBeFocused()
    await expect(deactivate).toHaveReceivedEventTimes(1)
    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-active/)
    await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-inactive/)
  })

  test('Enter and Space on a legend entry emit dsSelect with the series', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend'))
    const chart = chartOf(page)
    const select = await chart.el.spyOnEvent('dsSelect')
    await chart.legendItem('Costs').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await expect(select).toHaveReceivedEventTimes(2)
    await expect(select).toHaveReceivedEventDetail({ source: 'legend', series: 'Costs' })
    await expect(chart.legendItem('Costs')).toBeFocused()
  })

  test('timeline thumbs: arrows, Home, End and PageUp/PageDown move the thumb', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
    const chart = chartOf(page)
    const start = chart.timelineHandle('start')
    const end = chart.timelineHandle('end')
    await start.focus()
    await page.keyboard.press('ArrowRight')
    await expect(start).toHaveAttribute('aria-valuenow', '2')
    await page.keyboard.press('ArrowLeft')
    await expect(start).toHaveAttribute('aria-valuenow', '1')
    await end.focus()
    await page.keyboard.press('Home')
    await expect(end).toHaveAttribute('aria-valuenow', '1')
    await page.keyboard.press('End')
    await expect(end).toHaveAttribute('aria-valuenow', '25')
    await page.keyboard.press('PageDown')
    await expect(end).not.toHaveAttribute('aria-valuenow', '25')
    const after = Number(await end.evaluate(el => el.getAttribute('aria-valuenow')))
    expect(after).toBeGreaterThanOrEqual(21)
    expect(after).toBeLessThan(25)
    await page.keyboard.press('PageUp')
    await expect(end).toHaveAttribute('aria-valuenow', '25')
  })

  test('timeline thumbs never cross, and the reset button restores the range', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
    const chart = chartOf(page)
    const start = chart.timelineHandle('start')
    const end = chart.timelineHandle('end')
    await end.focus()
    await page.keyboard.press('Home')
    await expect(end).toHaveAttribute('aria-valuenow', '1')
    await page.keyboard.press('ArrowLeft')
    await expect(end).toHaveAttribute('aria-valuenow', '1')
    await start.focus()
    await page.keyboard.press('ArrowRight')
    await expect(chart.resetZoom).toBeVisible()
    await chart.resetZoom.focus()
    await page.keyboard.press('Enter')
    await expect(start).toBeFocused()
    await expect(start).toHaveAttribute('aria-valuenow', '1')
    await expect(chart.resetZoom).toHaveCount(0)
  })

  test('Tab order is start thumb, end thumb, reset', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
    const chart = chartOf(page)
    await chart.timelineHandle('start').focus()
    await page.keyboard.press('ArrowRight')
    await expect(chart.resetZoom).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(chart.timelineHandle('end')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(chart.resetZoom).toBeFocused()
  })

  test('the table toggle opens and closes with Enter and Space and keeps focus', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await chart.tableToggle.focus()
    await page.keyboard.press('Enter')
    await expect(chart.table).toBeVisible()
    await expect(chart.tableToggle).toBeFocused()
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Space')
    await expect(chart.table).toHaveCount(0)
    await expect(chart.tableToggle).toBeFocused()
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'false')
  })

  test('a scrolling table is a named, focusable region', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" show-data-table', MANY_SERIES, '320px'))
    const chart = chartOf(page)
    const region = chart.el.locator('[role="region"]')
    await expect(region).toHaveCount(1)
    await expect(region).toHaveAttribute('tabindex', '0')
    await expect(region).toHaveAccessibleName(/\S/)
    await chart.tableToggle.focus()
    await page.keyboard.press('Tab')
    await expect(region).toBeFocused()
  })

  for (const position of ['below', 'right']) {
    test(`tab order is plot, thumbs, reset, legend, table toggle with legend ${position}`, async ({ page }) => {
      await page.mount(mount(`aria-label="Chart" legend legend-position="${position}" timeline`, LONG_SERIES, '900px'))
      const chart = chartOf(page)
      await page.keyboard.press('Tab')
      await expect(chart.el.locator('[role="gridcell"]:focus')).toHaveCount(1)
      await page.keyboard.press('Tab')
      await expect(chart.timelineHandle('start')).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(chart.resetZoom).toBeVisible()
      await page.keyboard.press('Tab')
      await expect(chart.timelineHandle('end')).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(chart.resetZoom).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(chart.legendItem('S1')).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(chart.legendItem('S2')).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(chart.tableToggle).toBeFocused()
    })
  }
})

test.describe('focus visibility', () => {
  test('a keyboard-focused cell draws a ring of at least 2px that sits above the areas', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.focusRing).toBeVisible()
    const width = await chart.focusRing.evaluate(el => parseFloat(getComputedStyle(el).strokeWidth))
    expect(width).toBeGreaterThanOrEqual(2)
    const ringIsLast = await chart.focusRing.evaluate(el => {
      const layer = el.closest('svg')!
      const all = Array.from(layer.querySelectorAll('path.ds-area-chart__area, .ds-area-chart__focus-ring'))
      return all[all.length - 1] === el
    })
    expect(ringIsLast).toBe(true)
  })

  test('the ring follows the focused cell', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    const first = await chart.focusRing.boundingBox()
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 1)).toBeFocused()
    await expect.poll(async () => (await chart.focusRing.boundingBox())!.x).toBeGreaterThan(first!.x)
  })

  test('a pointer click on a point shows no ring', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await chart.clickPoint('Revenue', 1)
    await expect(chart.focusRing).toBeHidden()
  })

  test('the focused series is highlighted so focus never depends on the ring alone', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowDown')
    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-active/)
    await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-inactive/)
  })

  test('the tooltip does not cover the focused point (2.4.11)', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    for (let step = 0; step < 3; step++) {
      await expect(chart.tooltip).toBeVisible()
      const tip = (await chart.tooltip.boundingBox())!
      const ring = (await chart.focusRing.boundingBox())!
      const overlaps =
        tip.x < ring.x + ring.width &&
        tip.x + tip.width > ring.x &&
        tip.y < ring.y + ring.height &&
        tip.y + tip.height > ring.y
      expect(overlaps, `tooltip overlaps the focus ring at step ${step}`).toBe(false)
      await page.keyboard.press('ArrowRight')
    }
  })

  test('legend entries, table toggle, thumbs and reset show a visible focus indicator', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend timeline', LONG_SERIES, '900px'))
    const chart = chartOf(page)
    const indicator = (locator: Locator) =>
      locator.evaluate(el => {
        const style = getComputedStyle(el)
        return {
          shadow: style.boxShadow,
          outline: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0,
          stroke: style.stroke,
        }
      })
    for (const locator of [chart.legendItem('S1'), chart.tableToggle]) {
      await locator.focus()
      await page.keyboard.press('Shift+Tab')
      await locator.focus()
      const result = await indicator(locator)
      expect(result.shadow !== 'none' || result.outline, 'html control has a focus indicator').toBe(true)
    }
    for (const handle of ['start', 'end'] as const) {
      const thumb = chart.timelineHandle(handle)
      await thumb.focus()
      await page.keyboard.press('Shift+Tab')
      await thumb.focus()
      const ring = thumb.locator('.ds-area-chart__focus-ring')
      await expect(ring, `the ${handle} thumb shows its focus ring`).toBeVisible()
      expect((await indicator(ring)).stroke, `the ${handle} thumb ring has a stroke`).not.toBe('none')
    }
    await chart.timelineHandle('start').focus()
    await page.keyboard.press('ArrowRight')
    await chart.resetZoom.focus()
    await page.keyboard.press('Shift+Tab')
    await chart.resetZoom.focus()
    const reset = await indicator(chart.resetZoom)
    expect(reset.shadow !== 'none' || reset.outline, 'reset has a focus indicator').toBe(true)
  })

  test('forced colors: html controls keep an outline', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(mount('aria-label="Chart" legend'))
    const chart = chartOf(page)
    for (const locator of [chart.legendItem('Revenue'), chart.tableToggle]) {
      await locator.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      const outline = await locator.evaluate(el => {
        const style = getComputedStyle(el)
        return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) }
      })
      expect(outline.style).not.toBe('none')
      expect(outline.width).toBeGreaterThanOrEqual(2)
    }
  })
})

test.describe('tooltip (1.4.13)', () => {
  test('hover shows it, persists without a timeout and hides on pointer leave', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await chart.hoverPoint('Revenue', 1)
    await expect(chart.tooltip).toBeVisible()
    await page.waitForTimeout(3000)
    await expect(chart.tooltip).toBeVisible()
    await page.mouse.move(0, 0)
    await expect(chart.tooltip).toBeHidden()
  })

  test('hoverable: the pointer can move onto the tooltip and it stays', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await chart.hoverPoint('Revenue', 1)
    await expect(chart.tooltip).toBeVisible()
    const box = (await chart.tooltip.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 })
    await page.waitForTimeout(800)
    await expect(chart.tooltip).toBeVisible()
  })

  test('dismissable: Escape hides it while the pointer stays on the point', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await chart.hoverPoint('Revenue', 1)
    await expect(chart.tooltip).toBeVisible()
    await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-active/)
    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
    await expect(chart.seriesGroup('Revenue')).not.toHaveClass(/is-active/)
  })

  test('the tooltip text names the series and the value of the focused cell', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    await english(page)
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await expect(chart.tooltip).toContainText('Revenue')
    await expect(chart.tooltip).toContainText('30')
  })

  test('tooltip-disabled keeps the cell names complete', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" tooltip-disabled'))
    await english(page)
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.tooltip).toBeHidden()
    await expect(chart.cell('Revenue', 0)).toHaveAccessibleName(/Revenue.*1.*10/)
  })
})

test.describe('pointer', () => {
  test('select fires on pointer up, not on pointer down (2.5.2)', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    const select = await chart.el.spyOnEvent('dsSelect')
    const { x, y } = await chart.cellCenter('Revenue', 1)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await expect(select).toHaveReceivedEventTimes(0)
    await page.mouse.up()
    await expect(select).toHaveReceivedEventTimes(1)
  })

  test('a click on the timeline track moves the nearer thumb, no drag needed (2.5.7)', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
    const chart = chartOf(page)
    await chart.clickTimelineAt(0.9)
    await expect(chart.timelineHandle('end')).not.toHaveAttribute('aria-valuenow', '25')
    await expect(chart.timelineHandle('start')).toHaveAttribute('aria-valuenow', '1')
  })
})

test.describe('target size (2.5.8)', () => {
  test('data point hit areas where spacing allows', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await expectMinTargetSize(chart.cell('Revenue', 0))
    await expectMinTargetSize(chart.cell('Revenue', 1))
    await expectMinTargetSize(chart.cell('Costs', 2))
  })

  test('legend entries', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend', MANY_SERIES))
    const chart = chartOf(page)
    for (let index = 1; index <= 9; index++) await expectMinTargetSize(chart.legendItem(`Series ${index}`))
  })

  test('legend entries at 320 px', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend', TWO_SERIES, '320px'))
    const chart = chartOf(page)
    await expectMinTargetSize(chart.legendItem('Revenue'))
    await expectMinTargetSize(chart.legendItem('Costs'))
  })

  test('brush thumbs, hit area and drawn handle, and the reset button', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
    const chart = chartOf(page)
    await expectMinTargetSize(chart.timelineHandle('start').locator('.ds-area-chart__timeline-hit'))
    await expectMinTargetSize(chart.timelineHandle('end').locator('.ds-area-chart__timeline-hit'))
    await chart.timelineHandle('start').focus()
    await page.keyboard.press('ArrowRight')
    await expectMinTargetSize(chart.resetZoom)
  })

  test('thumb hit areas do not overlap when the thumbs touch', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
    const chart = chartOf(page)
    await chart.timelineHandle('end').focus()
    await page.keyboard.press('Home')
    const start = (await chart.timelineHandle('start').locator('.ds-area-chart__timeline-hit').boundingBox())!
    const end = (await chart.timelineHandle('end').locator('.ds-area-chart__timeline-hit').boundingBox())!
    expect(start.x + start.width).toBeLessThanOrEqual(end.x + 0.5)
  })

  test('table toggle', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    await expectMinTargetSize(chartOf(page).tableToggle)
  })
})

test.describe('color, contrast and forced colors', () => {
  test('1.4.1: series are told apart by name in the legend, the tooltip and the data table, not by color alone', async ({
    page,
  }) => {
    await page.mount(mount('aria-label="Chart" legend show-data-table'))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.legendItem('Revenue')).toHaveText('Revenue')
    await expect(chart.legendItem('Costs')).toHaveText('Costs')
    await chart.hoverPoint('Costs', 1)
    await expect(chart.tooltip).toContainText('Costs')
    await expect(chart.table.locator('th[scope="col"]')).toHaveText(['Revenue', 'Costs'])
  })

  test('1.4.11: resting areas keep a 3:1 contrast with the background', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend'))
    const chart = chartOf(page)
    const background = await systemColor(page, 'Canvas')
    const ratios = await areaContrasts(chart.areas, background)
    expect(ratios.length).toBeGreaterThan(0)
    ratios.forEach((ratio, index) => expect(ratio, `area ${index} contrast`).toBeGreaterThanOrEqual(3))
  })

  test('1.4.11: a dimmed area is measured against the background (documented, not gated)', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend'))
    const chart = chartOf(page)
    await chart.legendItem('Revenue').hover()
    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-inactive/)
    const background = await systemColor(page, 'Canvas')
    await expect.poll(() => chart.area('Costs').evaluate(path => Number(getComputedStyle(path).fillOpacity))).toBe(1)
    const [ratio] = await areaContrasts(chart.area('Costs'), background)
    test.info().annotations.push({
      type: 'contrast',
      description: `dimmed area ratio ${ratio.toFixed(2)}:1 (WCAG 1.4.11 asks 3:1)`,
    })
  })

  test('1.4.11: --area-chart-inactive-opacity dims the areas that are not highlighted', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend'))
    const chart = chartOf(page)
    await chart.el.evaluate(el => (el as HTMLElement).style.setProperty('--area-chart-inactive-opacity', '0.4'))
    await chart.legendItem('Revenue').hover()
    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-inactive/)
    await expect
      .poll(() => chart.area('Costs').evaluate(path => Number(getComputedStyle(path).fillOpacity)))
      .toBeCloseTo(0.4)
  })

  test('forced colors: areas keep a fill and get a CanvasText outline', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(mount('aria-label="Chart" legend'))
    const chart = chartOf(page)
    const text = await systemColor(page, 'CanvasText')
    for (const name of ['Revenue', 'Costs']) {
      await expect(chart.area(name)).not.toHaveCSS('fill', 'none')
      await expect(chart.area(name)).toHaveCSS('stroke', text)
      await expect(chart.area(name)).toHaveCSS('stroke-width', '1px')
    }
  })

  test('forced colors: the highlighted area outline is Highlight', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(mount('aria-label="Chart" legend'))
    const chart = chartOf(page)
    const highlight = await systemColor(page, 'Highlight')
    await chart.legendItem('Costs').hover()
    await expect(chart.seriesGroup('Costs')).toHaveClass(/is-active/)
    await expect(chart.area('Costs')).toHaveCSS('stroke', highlight)
  })

  test('forced colors: the focus ring is Highlight', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    const highlight = await systemColor(page, 'Highlight')
    await page.keyboard.press('Tab')
    await expect(chart.focusRing).toHaveCSS('stroke', highlight)
  })
})

test.describe('reduced motion (2.2.2)', () => {
  test('no running CSS animation with prefers-reduced-motion and animations enabled', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(mount('aria-label="Chart" animations legend'))
    const chart = chartOf(page)
    await expect(chart.areas.first()).toBeVisible()
    await expect(chart.el).not.toHaveClass(/is-animated/)
    const running = await chart.el.evaluate(el =>
      Array.from(el.shadowRoot!.querySelectorAll('*')).reduce((count, node) => count + node.getAnimations().length, 0),
    )
    expect(running).toBe(0)
  })

  test('the areas animate once without reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.mount(mount('aria-label="Chart" animations'))
    await expect(chartOf(page).el).toHaveClass(/is-animated/)
  })
})
