import { DsAreaChart, expect, test } from '@helvetia-design/playwright'

const DATA = [
  {
    name: 'Germany',
    series: [
      { name: 1, value: 70 },
      { name: 2, value: 90 },
      { name: 3, value: 80 },
    ],
  },
  {
    name: 'Small',
    series: [
      { name: 1, value: 10 },
      { name: 2, value: 15 },
      { name: 3, value: 12 },
    ],
  },
]

const mount = (attributes = '') =>
  `<div style="width: 100%"><ds-area-chart aria-label="Population" animations="false" ${attributes} data='${JSON.stringify(DATA)}'></ds-area-chart></div>`

test.describe('touch', () => {
  test(
    'a tap on the plot shows the tooltip of the nearest x, a tap outside hides it',
    { tag: '@touch' },
    async ({ page }) => {
      await page.mount(mount())
      const chart = new DsAreaChart(page.locator('ds-area-chart'))

      await chart.tapAt(0.5, 0.3)
      await expect(chart.tooltip).toBeVisible()
      await expect(chart.tooltip).toContainText('Germany')
      await expect(chart.tooltip).toContainText('Small')

      await page.touchscreen.tap(5, 700)
      await expect(chart.tooltip).toBeHidden()
    },
  )

  test(
    'a tap on a point of a small series under a larger area selects that point',
    { tag: '@touch' },
    async ({ page }) => {
      await page.mount(mount())
      const chart = new DsAreaChart(page.locator('ds-area-chart'))
      const select = await chart.el.spyOnEvent('dsSelect')

      await chart.tapPoint('Small', 1)

      await expect(chart.tooltip).toContainText('Small')
      await expect(chart.tooltip).not.toContainText('Germany')
      await expect(select).toHaveReceivedEventDetail({ source: 'point', series: 'Small', name: 2, value: 15 })
    },
  )

  test(
    'a tap on a legend entry highlights its series, a tap elsewhere releases it',
    { tag: '@touch' },
    async ({ page }) => {
      await page.mount(mount('legend'))
      const chart = new DsAreaChart(page.locator('ds-area-chart'))
      const select = await chart.el.spyOnEvent('dsSelect')

      await chart.legendItem('Small').tap()
      await expect(chart.seriesGroup('Small')).toHaveClass(/is-active/)
      await expect(chart.seriesGroup('Germany')).toHaveClass(/is-inactive/)
      await expect(select).toHaveReceivedEventDetail({ source: 'legend', series: 'Small' })

      await page.touchscreen.tap(5, 700)
      await expect(chart.seriesGroup('Germany')).not.toHaveClass(/is-inactive/)
    },
  )

  test('a tap on the timeline track moves the nearer handle', { tag: '@touch' }, async ({ page }) => {
    await page.mount(mount('timeline'))
    const chart = new DsAreaChart(page.locator('ds-area-chart'))

    await expect(chart.cells).toHaveCount(6)
    await chart.tapTimelineAt(0.9)

    await expect(chart.cells).toHaveCount(4)
    await expect(chart.timelineHandle('end')).toHaveAttribute('aria-valuenow', /^2\.8/)
    await chart.resetZoom.tap()
    await expect(chart.cells).toHaveCount(6)
  })
})
