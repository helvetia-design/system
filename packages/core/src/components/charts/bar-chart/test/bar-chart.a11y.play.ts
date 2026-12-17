import type { Locator, Page } from '@playwright/test'
import { DsBarChart, E2ELocator, expect, expectMinTargetSize, test } from '@helvetia-design/playwright'

const ITEMS = [
  { name: 'Germany', value: 83 },
  { name: 'USA', value: 311 },
  { name: 'France', value: 65 },
]

const SERIES = ITEMS.map(item => ({
  name: item.name,
  series: [
    { name: '2020', value: item.value },
    { name: '2021', value: item.value + 10 },
  ],
}))

const MANY_SERIES = Array.from({ length: 9 }, (_, index) => ({
  name: `Region ${index + 1}`,
  series: [
    { name: '2020', value: 10 + index * 7 },
    { name: '2021', value: 12 + index * 7 },
  ],
}))

const mount = (attributes: string, items: unknown = ITEMS, width = '600px') =>
  `<div style="width: ${width}"><ds-bar-chart ${attributes} style="--bar-chart-height: 360px" data='${JSON.stringify(items)}'></ds-bar-chart></div>`

const english = (page: Page) =>
  page.evaluate(() => {
    ;(window as any).DesignSystem.config.language = 'en'
  })

const chartOf = (page: { locator: (selector: string) => E2ELocator }) => new DsBarChart(page.locator('ds-bar-chart'))

test.describe('axe scans', () => {
  test('default with aria-label', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Population by country"'))
    await a11y('ds-bar-chart')
  })

  test('without any name (fallback name)', async ({ page, a11y }) => {
    await page.mount(mount(''))
    await a11y('ds-bar-chart')
  })

  test('empty data', async ({ page, a11y }) => {
    await page.mount(`<ds-bar-chart aria-label="Population"></ds-bar-chart>`)
    await a11y('ds-bar-chart')
  })

  test('horizontal with axis labels and data labels', async ({ page, a11y }) => {
    await page.mount(
      mount(
        'aria-label="Population" orientation="horizontal" show-data-label x-axis-label="Millions" y-axis-label="Country"',
      ),
    )
    await a11y('ds-bar-chart')
  })

  test('legend with title and legend position right', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Population" legend legend-title="Country" legend-position="right"', SERIES))
    await a11y('ds-bar-chart')
  })

  test('heading and subheading name the chart', async ({ page, a11y }) => {
    await page.mount(mount('heading="Population by country" subheading="In millions"'))
    await a11y('ds-bar-chart')
  })

  test('data table open through the toggle', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Population"'))
    await chartOf(page).tableToggle.click()
    await a11y('ds-bar-chart')
  })

  test('nine series with legend', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Regions" legend', MANY_SERIES))
    await a11y('ds-bar-chart')
  })

  test('tooltip visible through keyboard focus', async ({ page, a11y }) => {
    await page.mount(mount('aria-label="Population"'))
    await page.keyboard.press('Tab')
    await expect(chartOf(page).tooltip).toBeVisible()
    await a11y('ds-bar-chart')
  })
})

test.describe('semantics and ARIA', () => {
  test('the figure is named from aria-label and described by the summary', async ({ page }) => {
    await page.mount(mount('aria-label="Population by country" y-axis-label="Millions"'))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.figure).toHaveAttribute('aria-label', 'Population by country')
    const describedBy = await chart.figure.evaluate(el => el.getAttribute('aria-describedby'))
    expect(describedBy).toBeTruthy()
    await expect(chart.summary).toHaveText(
      '3 bars. Y axis (Millions) from 0 to 311. Data table available below the chart.',
    )
    await expect(chart.el.locator(`[id="${describedBy}"]`)).toHaveText(/3 bars/)
  })

  test('the summary names the x axis as the value axis for horizontal bars', async ({ page }) => {
    await page.mount(mount('aria-label="Population" orientation="horizontal"', [{ name: 'USA', value: 311 }]))
    await english(page)
    await expect(chartOf(page).summary).toHaveText(/^1 bar\. X axis from 0 to /)
  })

  test('the heading names the figure when there is no aria-label', async ({ page }) => {
    await page.mount(mount('heading="Population by country"'))
    const chart = chartOf(page)
    await expect(chart.heading).toHaveText('Population by country')
    await expect(chart.figure).toHaveAccessibleName('Population by country')
  })

  test('aria-labelledby wins over the heading', async ({ page }) => {
    await page.mount(`<p id="title">Outside title</p>${mount('aria-labelledby="title" heading="Inside"')}`)
    await expect(chartOf(page).figure).toHaveAccessibleName('Outside title')
  })

  test('without a name the figure falls back to a generated name', async ({ page }) => {
    await page.mount(mount(''))
    await english(page)
    await expect(chartOf(page).figure).toHaveAccessibleName('Bar chart')
  })

  test('the svg is role none and has no native title or desc', async ({ page }) => {
    await page.mount(mount('aria-label="Chart"'))
    const chart = chartOf(page)
    await expect(chart.chart).toHaveAttribute('role', 'none')
    await expect(chart.el.locator('svg[part="chart"] title, svg[part="chart"] desc')).toHaveCount(0)
  })

  test('axes, bars, data labels and pointer targets are hidden from the accessibility tree', async ({ page }) => {
    await page.mount(mount('aria-label="Chart" show-data-label'))
    const chart = chartOf(page)
    const hidden = (locator: Locator) => locator.first().evaluate(el => !!el.closest('[aria-hidden="true"]'))
    expect(await hidden(chart.xAxisGroup), 'x axis').toBe(true)
    expect(await hidden(chart.yAxisGroup), 'y axis').toBe(true)
    expect(await hidden(chart.bars), 'bar').toBe(true)
    expect(await hidden(chart.dataLabels), 'data label').toBe(true)
    expect(await hidden(chart.hitAreas), 'pointer target').toBe(true)
    await expect(chart.tooltip).toHaveAttribute('aria-hidden', 'true')
  })

  test('grid structure: name, hint, one row, one cell per bar', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.grid).toHaveAttribute('aria-label', 'Population, data points')
    await expect(chart.grid).toHaveAttribute('aria-rowcount', '1')
    await expect(chart.grid).toHaveAttribute('aria-colcount', '3')
    await expect(chart.grid.locator('[role="row"]')).toHaveCount(1)
    await expect(chart.cells).toHaveCount(3)
    const hintId = await chart.grid.getAttribute('aria-describedby')
    await expect(chart.el.locator(`[id="${hintId}"]`)).toHaveText(
      'Use arrow keys to move between bars. Press Enter to select.',
    )
  })

  test('every gridcell is named with the category and the value, and has its column index', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await expect(chart.cell('Germany')).toHaveAttribute('aria-label', 'Germany, 83')
    await expect(chart.cell('USA')).toHaveAttribute('aria-label', 'USA, 311')
    await expect(chart.cell('USA')).toHaveAttribute('aria-colindex', '2')
  })

  test('the cell name follows tooltipFormatting', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await chart.el.evaluate((el: HTMLDsBarChartElement) => {
      el.tooltipFormatting = context => `${context.name}\n${context.formattedValue} million`
    })
    await expect(chart.cell('USA')).toHaveAttribute('aria-label', 'USA, 311 million')
  })

  test('exactly one cell is a tab stop, also after the data changes', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await expect(chart.el.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
    await chart.cell('France').focus()
    await chart.el.evaluate((el: HTMLDsBarChartElement) => {
      el.data = [{ name: 'Italy', value: 59 }]
    })
    await expect(chart.el.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
    await expect(chart.cell('Italy')).toBeFocused()
  })

  test('empty data offers nothing focusable and says no data', async ({ page }) => {
    await page.mount(`<ds-bar-chart aria-label="Population"></ds-bar-chart>`)
    await english(page)
    const chart = chartOf(page)
    await expect(chart.grid).toHaveCount(0)
    await expect(chart.tableToggle).toHaveCount(0)
    await expect(chart.summary).toHaveText('No data')
  })

  test('the legend is a named list of native buttons with the series name as text', async ({ page }) => {
    await page.mount(mount('aria-label="Population" legend legend-title="Country"', SERIES))
    const chart = chartOf(page)
    await expect(chart.legendList).toHaveAttribute('aria-label', 'Country')
    await expect(chart.legendItems).toHaveCount(3)
    await expect(chart.legendItem('USA')).toHaveJSProperty('tagName', 'BUTTON')
    await expect(chart.legendItem('USA')).toHaveAccessibleName('USA')
  })

  test('the table toggle switches aria-expanded and controls the table container', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'false')
    const controls = await chart.tableToggle.getAttribute('aria-controls')
    await chart.tableToggle.click()
    await expect(chart.tableToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(chart.el.locator(`[id="${controls}"] table`)).toBeVisible()
  })

  test('data table: caption, column header and row headers', async ({ page }) => {
    await page.mount(mount('aria-label="Population" show-data-table'))
    await english(page)
    const chart = chartOf(page)
    await expect(chart.table.locator('caption')).toHaveText('Population')
    await expect(chart.table.locator('thead th[scope="col"]')).toHaveText(['Y axis'])
    await expect(chart.table.locator('tbody th[scope="row"]')).toHaveText(['Germany', 'USA', 'France'])
    await expect(chart.table.locator('tbody td')).toHaveText(['83', '311', '65'])
  })

  test('a scrolling table is a named, focusable region', async ({ page }) => {
    const name = 'Population'.repeat(8)
    await page.mount(mount(`aria-label="${name}" show-data-table`, ITEMS, '320px'))
    const chart = chartOf(page)
    await expect(chart.tableRegion).toHaveAttribute('role', 'region')
    await expect(chart.tableRegion).toHaveAttribute('tabindex', '0')
    await expect(chart.tableRegion).toHaveAccessibleName(await chart.table.locator('caption').innerText())
    await chart.tableToggle.focus()
    await page.keyboard.press('Tab')
    await expect(chart.tableRegion).toBeFocused()
  })

  test('a table that does not scroll is no region and takes no tab stop', async ({ page }) => {
    await page.mount(`${mount('aria-label="Population" show-data-table')}<button id="after">after</button>`)
    const chart = chartOf(page)
    await expect(chart.table).toBeVisible()
    await expect(chart.tableRegion).not.toHaveAttribute('role', /.*/)
    await expect(chart.tableRegion).not.toHaveAttribute('tabindex', /.*/)
    await chart.tableToggle.focus()
    await page.keyboard.press('Tab')
    await expect(page.locator('#after')).toBeFocused()
  })
})

test.describe('keyboard', () => {
  test('nothing receives focus on load', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    await expect(chartOf(page).chart).toBeVisible()
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
  })

  test('Tab enters the grid on the first bar and shows the tooltip', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.cell('Germany')).toBeFocused()
    await expect(chart.tooltip).toBeVisible()
  })

  test('arrow keys move without wrapping, Home, End, PageDown and PageUp jump', async ({ page }) => {
    await page.mount(
      mount(
        'aria-label="Regions"',
        Array.from({ length: 25 }, (_, i) => ({ name: `R${i}`, value: i })),
      ),
    )
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowLeft')
    await expect(chart.cell('R0')).toBeFocused()
    await page.keyboard.press('PageDown')
    await expect(chart.cell('R10')).toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(chart.cell('R0')).toBeFocused()
    await page.keyboard.press('End')
    await expect(chart.cell('R24')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(chart.cell('R24')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(chart.cell('R0')).toBeFocused()
  })

  test('arrow keys do not change anything but focus and highlight (3.2.1)', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    const select = await chart.el.spyOnEvent('dsSelect')
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await expect(select).toHaveReceivedEventTimes(0)
    await expect(chart.bars).toHaveCount(3)
  })

  test('Escape hides the tooltip, keeps focus, and an arrow key shows it again', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
    await expect(chart.cell('Germany')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(chart.tooltip).toBeVisible()
  })

  test('Tab leaves the grid and Shift+Tab comes back to the remembered bar, no trap', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Tab')
    await expect(chart.tableToggle).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(chart.cell('USA')).toBeFocused()
  })

  test('the grid emits dsActivate on entry and dsDeactivate on leaving', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    const activate = await chart.el.spyOnEvent('dsActivate')
    const deactivate = await chart.el.spyOnEvent('dsDeactivate')
    await page.keyboard.press('Tab')
    await expect(activate).toHaveReceivedEventDetail({
      value: { name: 'Germany', value: 83 },
      entries: [{ name: 'Germany', value: 83 }],
    })
    await page.keyboard.press('Tab')
    await expect(deactivate).toHaveReceivedEventTimes(1)
  })

  test('legend entries and the table toggle work with Enter and Space', async ({ page }) => {
    await page.mount(mount('aria-label="Population" legend', SERIES))
    const chart = chartOf(page)
    const select = await chart.el.spyOnEvent('dsSelect')
    await chart.legendItem('USA').focus()
    await page.keyboard.press('Enter')
    await expect(select).toHaveReceivedEventDetail({ source: 'legend', name: 'USA' })
    await chart.tableToggle.focus()
    await page.keyboard.press(' ')
    await expect(chart.table).toBeVisible()
  })
})

test.describe('focus visibility', () => {
  test('a keyboard-focused bar draws a ring of at least 2px with a halo, above the bars', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.focusRing).toBeVisible()
    const width = await chart.focusRing.evaluate(el => parseFloat(getComputedStyle(el).strokeWidth))
    expect(width).toBeGreaterThanOrEqual(2)
    const halo = chart.el.locator('.ds-bar-chart__focus-ring-halo')
    expect(await halo.evaluate(el => parseFloat(getComputedStyle(el).strokeWidth))).toBeGreaterThan(width)
    const ringIsLast = await chart.focusRing.evaluate(el => {
      const all = Array.from(el.closest('svg')!.querySelectorAll('.ds-bar-chart__bar, .ds-bar-chart__focus-ring'))
      return all[all.length - 1] === el
    })
    expect(ringIsLast).toBe(true)
  })

  test('the ring surrounds the focused bar and follows focus', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    const first = (await chart.focusRing.boundingBox())!
    await page.keyboard.press('ArrowRight')
    await expect.poll(async () => (await chart.focusRing.boundingBox())!.x).toBeGreaterThan(first.x)
    const ring = (await chart.focusRing.boundingBox())!
    // The fill box: Chrome adds the miter limit of the active outline to the bounding box of a stroked path.
    const bar = await chart.bar('USA').evaluate((el: SVGPathElement) => {
      const box = el.getBBox()
      const matrix = el.getScreenCTM()!
      return { x: matrix.e + box.x * matrix.a, y: matrix.f + box.y * matrix.d, width: box.width * matrix.a }
    })
    expect(ring.x).toBeLessThan(bar.x)
    expect(ring.x + ring.width).toBeGreaterThan(bar.x + bar.width)
    expect(ring.y).toBeLessThan(bar.y)
  })

  test('a pointer click on a bar shows no ring', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await chart.clickBar('USA')
    await expect(chart.focusRing).toBeHidden()
  })

  test('the focused bar is highlighted so focus never depends on the ring alone', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.bar('Germany')).toHaveClass(/is-active/)
    const stroke = await chart.bar('Germany').evaluate(el => parseFloat(getComputedStyle(el).strokeWidth))
    expect(stroke).toBeGreaterThan(0)
  })

  test('the tooltip does not cover the focused bar (2.4.11)', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await expect(chart.tooltip).toBeVisible()
    await expect(chart.tooltip).toContainText('USA')
    const bar = (await chart.bar('USA').boundingBox())!
    await expect
      .poll(async () => {
        const tip = (await chart.tooltip.boundingBox())!
        return tip.x >= bar.x + bar.width || tip.x + tip.width <= bar.x
      })
      .toBe(true)
  })

  test('legend entries and the toggle show a visible focus indicator, also in forced colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(mount('aria-label="Population" legend', SERIES))
    const chart = chartOf(page)
    for (const locator of [chart.legendItem('USA'), chart.tableToggle]) {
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
  test('hover shows it, it persists without a timeout and hides on pointer leave', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await chart.hoverBar('USA')
    await expect(chart.tooltip).toBeVisible()
    await page.waitForTimeout(600)
    await expect(chart.tooltip).toBeVisible()
    await page.mouse.move(5, 700)
    await expect(chart.tooltip).toBeHidden()
  })

  test('hoverable: the pointer can move onto the tooltip and it stays', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await chart.hoverBar('USA')
    await expect(chart.tooltip).toBeVisible()
    const tip = (await chart.tooltip.boundingBox())!
    await page.mouse.move(tip.x + tip.width / 2, tip.y + tip.height / 2, { steps: 4 })
    await page.waitForTimeout(300)
    await expect(chart.tooltip).toBeVisible()
  })

  test('dismissable: Escape hides it while the pointer stays on the bar', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    await chart.hoverBar('USA')
    await expect(chart.tooltip).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(chart.tooltip).toBeHidden()
  })

  test('tooltip-disabled keeps the cell names complete', async ({ page }) => {
    await page.mount(mount('aria-label="Population" tooltip-disabled'))
    const chart = chartOf(page)
    await page.keyboard.press('Tab')
    await expect(chart.tooltip).toBeHidden()
    await expect(chart.cell('Germany')).toHaveAttribute('aria-label', 'Germany, 83')
  })
})

test.describe('pointer', () => {
  test('select fires on pointer up, not on pointer down (2.5.2)', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    const select = await chart.el.spyOnEvent('dsSelect')
    const bar = (await chart.bar('USA').boundingBox())!
    await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2)
    await page.mouse.down()
    await expect(select).toHaveReceivedEventTimes(0)
    await page.mouse.up()
    await expect(select).toHaveReceivedEventTimes(1)
  })
})

test.describe('target size (2.5.8)', () => {
  test('pointer targets of the bars, also for thin bars at 320px', async ({ page }) => {
    await page.mount(
      mount(
        'aria-label="Regions"',
        Array.from({ length: 20 }, (_, i) => ({ name: `R${i}`, value: i + 1 })),
        '320px',
      ),
    )
    const chart = chartOf(page)
    await expect(chart.hitAreas).toHaveCount(20)
    await expectMinTargetSize(chart.hitAreas.nth(0))
    await expectMinTargetSize(chart.hitAreas.nth(10))
  })

  test('legend entries, also at 320px', async ({ page }) => {
    await page.mount(mount('aria-label="Regions" legend', MANY_SERIES, '320px'))
    const chart = chartOf(page)
    for (let index = 1; index <= 9; index++) await expectMinTargetSize(chart.legendItem(`Region ${index}`).first())
  })

  test('table toggle', async ({ page }) => {
    await page.mount(mount('aria-label="Population"'))
    await expectMinTargetSize(chartOf(page).tableToggle)
  })
})

test.describe('non-text contrast and forced colors', () => {
  test('bars use system colors in forced colors mode', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.mount(mount('aria-label="Population"'))
    const chart = chartOf(page)
    const canvasText = await page.evaluate(() => {
      const probe = document.createElement('div')
      probe.style.color = 'CanvasText'
      document.body.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    })
    await expect(chart.bar('USA')).toHaveCSS('fill', canvasText)
  })
})

test.describe('reduced motion (2.2.2)', () => {
  test('no running CSS animation with prefers-reduced-motion and animations enabled', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.mount(mount('aria-label="Population" animations legend'))
    const chart = chartOf(page)
    await expect(chart.bars.first()).toBeVisible()
    const running = await chart.el.evaluate(el =>
      Array.from(el.shadowRoot!.querySelectorAll('*')).reduce((count, node) => count + node.getAnimations().length, 0),
    )
    expect(running).toBe(0)
  })

  test('the bars animate once without reduced motion', async ({ page }) => {
    await page.mount(mount('aria-label="Population" animations'))
    await expect(chartOf(page).el).toHaveClass(/is-animated/)
  })
})
