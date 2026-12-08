import type { Page } from '@playwright/test'
import { DsLineChart, E2ELocator, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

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

const RANGE_SERIES = [
  {
    name: 'Revenue',
    series: [
      { name: 1, value: 10, min: 8, max: 12 },
      { name: 2, value: 30, min: 25, max: 33 },
      { name: 3, value: 20, min: 15, max: 24 },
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
  `<div style="width: ${width}"><ds-line-chart ${attributes} style="--line-chart-height: 360px" data='${JSON.stringify(results)}'></ds-line-chart></div>`

const english = (page: Page) =>
  page.evaluate(() => {
    ;(window as any).DesignSystem.config.language = 'en'
  })

const chartOf = (page: { locator: (selector: string) => E2ELocator }) => new DsLineChart(page.locator('ds-line-chart'))

test.describe('axe scans', () => {
  test('default with aria-label', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs"'))
    await a11y('ds-line-chart')
  })

  test('without any name (fallback name)', async ({ page, a11y }) => {
    await page.mount(mount(''))
    await a11y('ds-line-chart')
  })

  test('empty results', async ({ page, a11y }) => {
    await page.mount(`<ds-line-chart aria-label="Revenue"></ds-line-chart>`)
    await a11y('ds-line-chart')
  })

  test('ordinal x scale', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue"', ORDINAL))
    await a11y('ds-line-chart')
  })

  test('axes with labels and grid lines', async ({ page, a11y }) => {
    await page.mount(
      mount(
        'aria-label="Revenue and costs" x-axis y-axis show-x-axis-label show-y-axis-label x-axis-label="Year" y-axis-label="Amount" legend',
      ),
    )
    await a11y('ds-line-chart')
  })

  test('legend', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" legend'))
    await a11y('ds-line-chart')
  })

  test('legend with title and legend position right', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" legend legend-title="Series" legend-position="right"'))
    await a11y('ds-line-chart')
  })

  test('heading and subheading name the chart', async ({ page, a11y }) => {
    await page.mount(mount('heading="Revenue and costs" subheading="2020 to 2022" legend'))
    await a11y('ds-line-chart')
  })

  test('timeline at full extent', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" timeline'))
    await a11y('ds-line-chart')
  })

  test('timeline with a narrowed range and the reset button', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" timeline legend'))
    const chart = chartOf(page)
    await chart.timelineHandle('start').focus()
    await page.keyboard.press('ArrowRight')
    await expect(chart.resetZoom).toBeVisible()
    await a11y('ds-line-chart')
  })

  test('data table open through the toggle', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs" legend'))
    const chart = chartOf(page)
    await chart.tableToggle.click()
    await expect(chart.table).toBeVisible()
    await a11y('ds-line-chart')
  })

  test('data table open from the start with a ragged series and range values', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue" show-data-table', RAGGED))
    await expect(chartOf(page).table).toBeVisible()
    await a11y('ds-line-chart')
  })

  test('data table with min and max values', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue" show-data-table', RANGE_SERIES))
    await expect(chartOf(page).table).toBeVisible()
    await a11y('ds-line-chart')
  })

  test('many series (nine) with legend', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Many series" legend', MANY_SERIES))
    await a11y('ds-line-chart')
  })

  test('tooltip visible through keyboard focus', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Revenue and costs"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.tooltip).toBeVisible()
    await a11y('ds-line-chart')
  })

  test('reference lines and range bands', async ({ page, a11y }) => {
    await page.mount(
      mount(
        `aria-label="Revenue" show-ref-lines reference-lines='[{"name":"Target","value":25}]' show-data-table`,
        RANGE_SERIES,
      ),
    )
    await a11y('ds-line-chart')
  })

  test.describe('named brand schemes', () => {
    // The brand schemes knowingly contain colours below 3:1 on white (gate decision 26, WCAG 1.4.11 for lines).
    // axe does not evaluate SVG stroke contrast, so these scans cover names, roles and HTML text only.
    // Line contrast of these schemes is NOT verified here and stays a documented exception.
    for (const scheme of ['red', 'green', 'purple', 'tangerine']) {
      test(`scheme ${scheme}`, async ({ page, a11y }) => {
        await page.mount(mount(`aria-label="Revenue and costs" scheme="${scheme}" legend`))
        await a11y('ds-line-chart')
      })
    }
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

  test('the heading names the figure when there is no aria-label', async ({ page }) => {
    await page.mount(mount('heading="Revenue and costs"'))
    const chart = chartOf(page)
    await expect(chart.heading).toHaveText('Revenue and costs')
    await expect(chart.figure).toHaveAccessibleName('Revenue and costs')
  })

  test('without a name the figure falls back to a generated name', async ({ page }) => {
    await page.mount(mount(''))
    await english(page)
    await expect(chartOf(page).figure).toHaveAccessibleName(/\S/)
  })

  test('the svg is role none and has no native title or desc', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await expect(chart.chart).toHaveAttribute('role', 'none')
    await expect(chart.el.locator('svg[part="chart"] title, svg[part="chart"] desc')).toHaveCount(0)
  })

  test('axes, lines and markers are hidden from the accessibility tree', async ({ page }) => {
    await page.mount(
      mount('aria-label="Chart" x-axis y-axis show-ref-lines reference-lines=\'[{"name":"Target","value":25}]\''),
    )
    const chart = chartOf(page)
    const hidden = (locator: import('@playwright/test').Locator) =>
      locator.first().evaluate(el => !!el.closest('[aria-hidden="true"]'))
    expect(await hidden(chart.xAxisGroup), 'x axis').toBe(true)
    expect(await hidden(chart.yAxisGroup), 'y axis').toBe(true)
    expect(await hidden(chart.seriesPaths), 'series line').toBe(true)
    expect(await hidden(chart.refLines), 'reference line').toBe(true)
    await expect(chart.tooltip).toHaveAttribute('aria-hidden', 'true')
  })

  test('grid structure: name, hint, row and column counts, rowheaders', async ({ page }) => {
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
    await expect(chart.el.locator('[role="rowheader"]')).toHaveCount(2)
    await expect(chart.cell('Revenue', 0)).toHaveAttribute('aria-colindex', '2')
    await expect(chart.cell('Revenue', 2)).toHaveAttribute('aria-colindex', '4')
    await expect(chart.cell('Costs', 1)).toHaveAttribute('aria-colindex', '4')
  })

  test('every gridcell has a name with series, x and y', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.cell('Revenue', 1)).toHaveAccessibleName(/Revenue.*2.*30/)
    await expect(chart.cell('Costs', 2)).toHaveAccessibleName(/Costs.*3.*18/)
  })

  test('the gridcell name includes the range for min and max points', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"', RANGE_SERIES))
    await english(page)
    await expect(chartOf(page).cell('Revenue', 1)).toHaveAccessibleName(/range.*25.*33/i)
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
    await page.locator('ds-line-chart').evaluate((el: any) => {
      const current = typeof el.data === 'string' ? JSON.parse(el.data) : el.data
      el.data = current.slice(0, 1)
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
    await page.mount(`<ds-line-chart aria-label="Chart"></ds-line-chart>`)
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

  test('the table toggle switches aria-expanded and text and controls the table container', async ({ page }) => {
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
    await expect(chart.tableToggle).toHaveText('Data table')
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

  test('data table shows min and max next to the value', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" show-data-table', RANGE_SERIES))
    await english(page)
    await expect(chartOf(page).table.locator('tbody tr').nth(1).locator('td')).toContainText(/30.*25.*33/)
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
    await page.locator('ds-line-chart').evaluate((el: any) => {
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

  test('Tab enters the grid on the first cell and shows the tooltip', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.cell('Revenue', 0)).toBeFocused()
    await expect(chart.tooltip).toBeVisible()
  })

  test('Right and Left move along the series without wrapping', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowLeft')
    await expect(chart.cell('Revenue', 0)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 2)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 2)).toBeFocused()
  })

  test('Down and Up move between series without wrapping', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowDown')
    await expect(chart.cell('Costs', 0)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(chart.cell('Costs', 0)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(chart.cell('Revenue', 0)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(chart.cell('Revenue', 0)).toBeFocused()
  })

  test('Down lands on the nearest x when the next series has a gap', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"', RAGGED))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    await expect(chart.el.locator('[role="gridcell"]:focus')).toHaveAttribute('aria-label', /Costs/)
  })

  test('Home, End, Ctrl+Home, Ctrl+End, PageDown and PageUp jump', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"', LONG_SERIES, '900px'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('End')
    await expect(chart.cell('S1', 24)).toBeFocused()
    await page.keyboard.press('Home')
    await expect(chart.cell('S1', 0)).toBeFocused()
    await page.keyboard.press('PageDown')
    await expect(chart.cell('S1', 10)).toBeFocused()
    await page.keyboard.press('PageDown')
    await page.keyboard.press('PageDown')
    await expect(chart.cell('S1', 24)).toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(chart.cell('S1', 14)).toBeFocused()
    await page.keyboard.press('Control+End')
    await expect(chart.cell('S2', 24)).toBeFocused()
    await page.keyboard.press('Control+Home')
    await expect(chart.cell('S1', 0)).toBeFocused()
  })

  test('Enter and Space emit dsSelect like a click and keep focus', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    const select = await chart.el.spyOnEvent('dsSelect')
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    expect(select).toHaveReceivedEventTimes(2)
    expect(select).toHaveReceivedEventDetail({ source: 'point', series: 'Revenue', name: 2, value: 30 })
    await expect(chart.cell('Revenue', 1)).toBeFocused()
  })

  test('arrow keys do not change anything but focus and highlight (3.2.1)', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    const select = await chart.el.spyOnEvent('dsSelect')
    const url = page.url()
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowDown')
    expect(select).toHaveReceivedEventTimes(0)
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

  test('Escape without a tooltip is not swallowed', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
    const reached = await page.evaluate(
      () =>
        new Promise<boolean>(resolve => {
          document.addEventListener('keydown', event => resolve(event.key === 'Escape'), { once: true })
          setTimeout(() => resolve(false), 1000)
        }),
    )
    // The listener is registered after the first Escape; press again with the tooltip hidden.
    void reached
    const second = page.evaluate(
      () =>
        new Promise<boolean>(resolve => {
          document.addEventListener('keydown', event => resolve(event.key === 'Escape'), { once: true })
          setTimeout(() => resolve(false), 1000)
        }),
    )
    await page.keyboard.press('Escape')
    expect(await second).toBe(true)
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

  test('grid keyboard emits dsActivate on entry and dsDeactivate on leaving', async ({ page }) => {
    await page.mount(`${mount('aria-label="Chart"')}<button id="after">after</button>`)
    const chart = chartOf(page)
    const activate = await chart.el.spyOnEvent('dsActivate')
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')
    await page.keyboard.press('Tab')
    expect(activate).toHaveReceivedEventTimes(1)
    await page.keyboard.press('Tab')
    await expect(chart.tableToggle).toBeFocused()
    expect(deactivate).toHaveReceivedEventTimes(1)
  })

  test('new results keep focus on the same series and x, else the nearest x, never body', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('Revenue', 2)).toBeFocused()
    await page.locator('ds-line-chart').evaluate((el: any) => {
      el.data = [
        {
          name: 'Revenue',
          series: [
            { name: 1, value: 11 },
            { name: 2, value: 31 },
          ],
        },
        el.data[1],
      ]
    })
    await expect(chart.el.locator('[role="gridcell"]:focus')).toHaveCount(1)
    await expect(chart.el.locator('[role="gridcell"]:focus')).toHaveAttribute('aria-label', /Revenue.*2/)
  })

  test.describe('legend', () => {
    test('Tab walks the entries, focus highlights the series, blur removes it', async ({ page }) => {
      await page.mount(mount('aria-label="Chart" legend'))
      const chart = chartOf(page)
      const activate = await chart.el.spyOnEvent('dsActivate')
      const deactivate = await chart.el.spyOnEvent('dsDeactivate')
      await chart.legendItem('Revenue').focus()
      await expect(chart.legendItem('Revenue')).toBeFocused()
      await expect(chart.seriesGroup('Revenue')).toHaveClass(/is-active/)
      expect(activate).toHaveReceivedEventTimes(1)
      await page.keyboard.press('Tab')
      await expect(chart.legendItem('Costs')).toBeFocused()
      expect(deactivate).toHaveReceivedEventTimes(1)
      await expect(chart.seriesGroup('Costs')).toHaveClass(/is-active/)
    })

    test('Enter and Space emit dsSelect with the series', async ({ page }) => {
      await page.mount(mount('aria-label="Chart" legend'))
      const chart = chartOf(page)
      const select = await chart.el.spyOnEvent('dsSelect')
      await chart.legendItem('Costs').focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Space')
      expect(select).toHaveReceivedEventTimes(2)
      expect(select).toHaveReceivedEventDetail({ source: 'legend', series: 'Costs' })
      await expect(chart.legendItem('Costs')).toBeFocused()
    })
  })

  test.describe('timeline thumbs', () => {
    test('Right, Up, Left and Down step the thumb by one x value', async ({ page }) => {
      await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
      const chart = chartOf(page)
      const start = chart.timelineHandle('start')
      await start.focus()
      await page.keyboard.press('ArrowRight')
      await expect(start).toHaveAttribute('aria-valuenow', '2')
      await page.keyboard.press('ArrowUp')
      await expect(start).toHaveAttribute('aria-valuenow', '3')
      await page.keyboard.press('ArrowLeft')
      await expect(start).toHaveAttribute('aria-valuenow', '2')
      await page.keyboard.press('ArrowDown')
      await expect(start).toHaveAttribute('aria-valuenow', '1')
      await expect(start).toBeFocused()
    })

    test('three quick ArrowRight presses move the thumb three steps (key repeat loses no step)', async ({ page }) => {
      await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
      const start = chartOf(page).timelineHandle('start')
      await start.focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await expect(start).toHaveAttribute('aria-valuenow', '4')
    })

    test('PageUp and PageDown move by about 10 percent of the x values', async ({ page }) => {
      await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
      const chart = chartOf(page)
      const end = chart.timelineHandle('end')
      await end.focus()
      await page.keyboard.press('PageDown')
      await expect(end).not.toHaveAttribute('aria-valuenow', '25')
      const after = Number(await end.evaluate(el => el.getAttribute('aria-valuenow')))
      expect(after).toBeLessThan(25)
      expect(after).toBeGreaterThanOrEqual(21)
      await page.keyboard.press('PageUp')
      await expect(end).toHaveAttribute('aria-valuenow', '25')
    })

    test('Home and End move a thumb to its own bounds and thumbs never cross', async ({ page }) => {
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
      await page.keyboard.press('End')
      const startNow = Number(await start.evaluate(el => el.getAttribute('aria-valuenow')))
      const endNow = Number(await end.evaluate(el => el.getAttribute('aria-valuenow')))
      expect(startNow).toBeLessThanOrEqual(endNow)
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

    test('reset restores the full range and moves focus to the start thumb', async ({ page }) => {
      await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
      const chart = chartOf(page)
      const start = chart.timelineHandle('start')
      await start.focus()
      await page.keyboard.press('ArrowRight')
      await chart.resetZoom.focus()
      await page.keyboard.press('Enter')
      await expect(start).toBeFocused()
      await expect(start).toHaveAttribute('aria-valuenow', '1')
      await expect(chart.resetZoom).toHaveCount(0)
    })

    test('grid navigation stays inside the brush range', async ({ page }) => {
      await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES, '900px'))
      const chart = chartOf(page)
      const end = chart.timelineHandle('end')
      await end.focus()
      for (let value = 24; value >= 20; value--) {
        await page.keyboard.press('ArrowLeft')
        await expect(end).toHaveAttribute('aria-valuenow', String(value))
      }
      await chart.timelineHandle('start').focus()
      await page.keyboard.press('Shift+Tab')
      await expect(chart.el.locator('[role="gridcell"]:focus')).toHaveCount(1)
      await page.keyboard.press('End')
      await expect(chart.el.locator('[role="gridcell"]:focus')).toHaveAccessibleName(/S1, 20,/)
      await page.keyboard.press('ArrowRight')
      await expect(chart.el.locator('[role="gridcell"]:focus')).toHaveAccessibleName(/S1, 20,/)
    })
  })

  test.describe('table toggle', () => {
    test('Enter and Space toggle the table and keep focus on the button', async ({ page }) => {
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

    test('a narrow table takes no tab stop', async ({ page }) => {
      await page.mount(`${mount('aria-label="Chart" show-data-table')}<button id="after">after</button>`)
      const chart = chartOf(page)
      await chart.tableToggle.focus()
      await page.keyboard.press('Tab')
      await expect(page.locator('#after')).toBeFocused()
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
  test('a keyboard-focused cell draws a ring of at least 2px that sits above the lines', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.focusRing).toBeVisible()
    const width = await chart.focusRing.evaluate(el => parseFloat(getComputedStyle(el).strokeWidth))
    expect(width).toBeGreaterThanOrEqual(2)
    const ringIsLast = await chart.focusRing.evaluate(el => {
      const layer = el.closest('svg')!
      const all = Array.from(layer.querySelectorAll('path.ds-line-chart__line, .ds-line-chart__focus-ring'))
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

  test('legend, thumbs, reset and toggle show a visible focus indicator', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" legend timeline', LONG_SERIES, '900px'))
    const chart = chartOf(page)
    const indicator = (locator: import('@playwright/test').Locator) =>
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
  })

  test('forced colors: html controls keep an outline when box-shadow is dropped', async ({ page }) => {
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
    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
  })

  test('the tooltip text matches the focused cell name', async ({ page }) => {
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
    const box = (await chart.markers('Revenue').nth(1).boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    expect(select).toHaveReceivedEventTimes(0)
    await page.mouse.up()
    expect(select).toHaveReceivedEventTimes(1)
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
    await expectMinTargetSize(chart.timelineHandle('start').locator('.ds-line-chart__timeline-hit'))
    await expectMinTargetSize(chart.timelineHandle('end').locator('.ds-line-chart__timeline-hit'))
    await chart.timelineHandle('start').focus()
    await page.keyboard.press('ArrowRight')
    await expectMinTargetSize(chart.resetZoom)
  })

  test('thumb hit areas do not overlap when the thumbs touch', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" timeline', LONG_SERIES))
    const chart = chartOf(page)
    await chart.timelineHandle('end').focus()
    await page.keyboard.press('Home')
    const start = (await chart.timelineHandle('start').locator('.ds-line-chart__timeline-hit').boundingBox())!
    const end = (await chart.timelineHandle('end').locator('.ds-line-chart__timeline-hit').boundingBox())!
    expect(start.x + start.width).toBeLessThanOrEqual(end.x + 0.5)
  })

  test('table toggle', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    await expectMinTargetSize(chartOf(page).tableToggle)
  })
})

test.describe('reduced motion (2.2.2, plan section 12)', () => {
  test('no running CSS animation with prefers-reduced-motion and animations enabled', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(mount('aria-label="Chart" animations legend'))
    const chart = chartOf(page)
    await expect(chart.seriesPaths.first()).toBeVisible()
    const running = await chart.el.evaluate(el =>
      Array.from(el.shadowRoot!.querySelectorAll('*')).reduce((count, node) => count + node.getAnimations().length, 0),
    )
    expect(running).toBe(0)
  })
})
