import { describe, expect, it } from 'vitest'
import { createTryFormat } from '../../common/chart.format'
import { buildBarChartModel, getNearestBarIndex, type BarChartModelInput } from '../bar-chart.model'

const ITEMS = [
  { name: 'Germany', value: 40 },
  { name: 'USA', value: 95 },
  { name: 'France', value: 20 },
]

const input = (overrides: Partial<BarChartModelInput> = {}): BarChartModelInput => ({
  width: 600,
  height: 400,
  items: ITEMS,
  orientation: 'vertical',
  xAxis: true,
  yAxis: true,
  roundDomains: true,
  trimXAxisTicks: true,
  trimYAxisTicks: true,
  maxXAxisTickLength: 16,
  maxYAxisTickLength: 16,
  rotateXAxisTicks: true,
  wrapTicks: false,
  showDataLabel: false,
  locale: 'de-CH',
  tickFontSize: 12,
  measureText: text => text.length * 6,
  palette: ['p1', 'p2'],
  barGap: 8,
  barMaxSize: 1000,
  barRadius: 4,
  tryFormat: createTryFormat(() => undefined),
  metricsVersion: 0,
  ...overrides,
})

describe('buildBarChartModel, vertical', () => {
  it('draws one bar per item, in data order, with a fixed gap', () => {
    const model = buildBarChartModel(input())
    expect(model.bars.map(bar => bar.name)).toEqual(['Germany', 'USA', 'France'])
    const [first, second] = model.bars
    expect(second.rect.x - (first.rect.x + first.rect.width)).toBeCloseTo(8)
    expect(model.bars[2].rect.x + model.bars[2].rect.width).toBeCloseTo(model.plotWidth)
  })

  it('makes the bar length proportional to the value, from a zero line at the bottom', () => {
    const model = buildBarChartModel(input())
    const [germany, usa] = model.bars
    expect(model.valueDomain).toEqual([0, 100])
    expect(usa.rect.y + usa.rect.height).toBeCloseTo(model.plotHeight)
    expect(usa.rect.height).toBeCloseTo(model.plotHeight * 0.95)
    expect(germany.rect.height / usa.rect.height).toBeCloseTo(40 / 95)
    expect(usa.rect.end).toBe('top')
  })

  it('grows negative values down from the zero line', () => {
    const model = buildBarChartModel(
      input({
        items: [
          { name: 'A', value: 50 },
          { name: 'B', value: -50 },
        ],
      }),
    )
    const [up, down] = model.bars
    expect(model.valueDomain).toEqual([-50, 50])
    expect(up.rect.y + up.rect.height).toBeCloseTo(model.plotHeight / 2)
    expect(down.rect.y).toBeCloseTo(model.plotHeight / 2)
    expect(down.rect.end).toBe('bottom')
  })

  it('keeps the raw maximum without rounding, and takes scaleMax over the data', () => {
    expect(buildBarChartModel(input({ roundDomains: false })).valueDomain).toEqual([0, 95])
    expect(buildBarChartModel(input({ roundDomains: false, scaleMax: 200 })).valueDomain).toEqual([0, 200])
  })

  it('does not draw past the plot when scaleMax is below a value', () => {
    const model = buildBarChartModel(input({ roundDomains: false, scaleMax: 50 }))
    expect(model.bars[1].rect.y).toBeCloseTo(0)
    expect(model.bars[1].rect.height).toBeCloseTo(model.plotHeight)
  })

  it('puts the category names on the x axis and the values on the y axis', () => {
    const model = buildBarChartModel(input())
    expect(model.xTicks.map(tick => tick.lines.join(' '))).toEqual(['Germany', 'USA', 'France'])
    expect(model.xTicks[0].x).toBeCloseTo(model.bars[0].rect.x + model.bars[0].rect.width / 2)
    expect(model.yTicks[0]).toEqual({ y: model.plotHeight, label: '0' })
    expect(model.yTicks[model.yTicks.length - 1]).toEqual({ y: 0, label: '100' })
  })

  it('gives the plot the freed space when an axis is hidden', () => {
    const base = buildBarChartModel(input())
    const noX = buildBarChartModel(input({ xAxis: false }))
    const noY = buildBarChartModel(input({ yAxis: false }))
    expect(noX.xTicks).toEqual([])
    expect(noX.plotHeight).toBeGreaterThan(base.plotHeight)
    expect(noY.yTicks).toEqual([])
    expect(noY.plotWidth).toBeGreaterThan(base.plotWidth)
  })

  it('caps the bar thickness and centers the bar in its slot', () => {
    const model = buildBarChartModel(input({ barMaxSize: 64 }))
    expect(model.bars[0].rect.width).toBe(64)
    expect(model.xTicks[0].x).toBeCloseTo(model.bars[0].rect.x + 32)
  })

  it('shows fewer category labels when they would overlap', () => {
    const items = Array.from({ length: 60 }, (_, index) => ({ name: `Category ${index}`, value: index }))
    const model = buildBarChartModel(input({ items, width: 320 }))
    expect(model.bars).toHaveLength(60)
    expect(model.xTicks.length).toBeLessThan(60)
    expect(model.xTicks.length).toBeGreaterThan(0)
  })

  it('makes every pointer target at least 24 units thick and as tall as the plot', () => {
    const items = Array.from({ length: 60 }, (_, index) => ({ name: String(index), value: index }))
    const model = buildBarChartModel(input({ items, width: 320 }))
    expect(model.bars[5].hit.width).toBe(24)
    expect(model.bars[5].hit.height).toBe(model.plotHeight)
  })

  it('picks the bar nearest to the pointer when the targets of thin bars overlap', () => {
    const items = Array.from({ length: 40 }, (_, index) => ({ name: String(index), value: index + 1 }))
    const model = buildBarChartModel(input({ items, width: 320 }))
    const bar = model.bars[10]
    const center = bar.rect.x + bar.rect.width / 2
    const covering = model.bars[11].hit
    expect(covering.x).toBeLessThan(center)
    expect(getNearestBarIndex(model, 11, (center - covering.x) / covering.width)).toBe(10)
    expect(getNearestBarIndex(model, 11, 0.5)).toBe(11)
  })

  it('keeps the bar under the pointer when the targets do not overlap', () => {
    const model = buildBarChartModel(input())
    expect(getNearestBarIndex(model, 1, 0.01)).toBe(1)
    expect(getNearestBarIndex(model, 1, 0.99)).toBe(1)
  })

  it('formats category names with the x formatter and values with the y formatter', () => {
    const model = buildBarChartModel(
      input({
        xAxisTickFormatting: value => `# ${value}`,
        yAxisTickFormatting: value => `${value} m`,
      }),
    )
    expect(model.xTicks[0].lines).toEqual(['# Germany'])
    expect(model.yTicks[0].label).toBe('0 m')
  })

  it('keeps the item name when the category formatter throws', () => {
    const model = buildBarChartModel(
      input({
        xAxisTickFormatting: () => {
          throw new Error('formatter failed')
        },
      }),
    )
    expect(model.xTicks.map(tick => tick.lines)).toEqual([['Germany'], ['USA'], ['France']])
  })

  it('rotates category labels that do not fit and reserves their height', () => {
    const items = Array.from({ length: 8 }, (_, index) => ({ name: `Category name ${index}`, value: index + 1 }))
    const rotated = buildBarChartModel(input({ items, width: 320 }))
    const flat = buildBarChartModel(input({ items, width: 320, rotateXAxisTicks: false }))
    expect(rotated.xAngle).toBe(-30)
    expect(flat.xAngle).toBe(0)
    expect(rotated.plotHeight).toBeLessThan(flat.plotHeight)
  })

  it('wraps category labels onto a second line with wrapTicks', () => {
    const items = Array.from({ length: 4 }, (_, index) => ({ name: `Category name${index}`, value: index + 1 }))
    const model = buildBarChartModel(input({ items, width: 320, wrapTicks: true, rotateXAxisTicks: false }))
    const plain = buildBarChartModel(input({ items: ITEMS, width: 320 }))
    expect(model.xAngle).toBe(0)
    expect(model.xTicks[0].lines).toHaveLength(2)
    expect(model.plotHeight).toBeLessThan(plain.plotHeight)
  })

  it('colors bars from the palette in a cycle, then the scheme, then custom colors', () => {
    expect(buildBarChartModel(input()).bars.map(bar => bar.color)).toEqual(['p1', 'p2', 'p1'])
    expect(buildBarChartModel(input({ scheme: { domain: ['s1'] } })).bars.map(bar => bar.color)).toEqual([
      's1',
      's1',
      's1',
    ])
    const custom = buildBarChartModel(input({ customColors: [{ name: 'USA', value: 'red' }] }))
    expect(custom.bars.map(bar => bar.color)).toEqual(['p1', 'red', 'p1'])
    expect(custom.entries[1]).toEqual({ name: 'USA', color: 'red', marker: 'square', markerFilled: true })
  })

  it('keeps a band for each of two items with the same name', () => {
    const model = buildBarChartModel(
      input({
        items: [
          { name: 'A', value: 1 },
          { name: 'A', value: 2 },
        ],
      }),
    )
    expect(model.bars[0].rect.x).not.toBe(model.bars[1].rect.x)
  })

  it('renders nothing for no data', () => {
    const model = buildBarChartModel(input({ items: [] }))
    expect(model.bars).toEqual([])
    expect(model.xTicks).toEqual([])
  })
})

describe('buildBarChartModel, data labels', () => {
  it('puts the formatted value above a positive bar and reserves room for it', () => {
    const plain = buildBarChartModel(input())
    const model = buildBarChartModel(input({ showDataLabel: true, items: [{ name: 'A', value: 1234.5 }] }))
    const bar = model.bars[0]
    expect(bar.label).toMatchObject({ anchor: 'middle', baseline: 'auto' })
    expect(bar.label!.text).toMatch(/^1.234\.5$/)
    expect(bar.label!.y).toBeLessThan(bar.rect.y)
    expect(model.plotTop).toBeGreaterThan(plain.plotTop)
    expect(plain.bars[0].label).toBeUndefined()
  })

  it('puts the label below a negative bar', () => {
    const model = buildBarChartModel(input({ showDataLabel: true, items: [{ name: 'A', value: -5 }] }))
    const bar = model.bars[0]
    expect(bar.label!.baseline).toBe('hanging')
    expect(bar.label!.y).toBeGreaterThan(bar.rect.y + bar.rect.height)
  })

  it('keeps the label of the lowest negative bar clear of the category labels', () => {
    const items = [
      { name: 'Q1', value: 40 },
      { name: 'Q2', value: -25 },
    ]
    const model = buildBarChartModel(input({ roundDomains: false, showDataLabel: true, items }))
    const bar = model.bars[1]
    expect(bar.label!.y + model.lineHeight).toBeLessThanOrEqual(model.plotHeight)
    const plain = buildBarChartModel(input({ roundDomains: false, items }))
    expect(plain.bars[1].rect.y + plain.bars[1].rect.height).toBeCloseTo(plain.plotHeight)
  })

  it('uses dataLabelFormatting and falls back when it throws', () => {
    const custom = buildBarChartModel(input({ showDataLabel: true, dataLabelFormatting: value => `${value} %` }))
    expect(custom.bars[0].label!.text).toBe('40 %')
    const failing = buildBarChartModel(
      input({
        showDataLabel: true,
        dataLabelFormatting: () => {
          throw new Error('boom')
        },
      }),
    )
    expect(failing.bars[0].label!.text).toBe('40')
  })
})

describe('buildBarChartModel, horizontal', () => {
  const horizontal = (overrides: Partial<BarChartModelInput> = {}) =>
    buildBarChartModel(input({ orientation: 'horizontal', ...overrides }))

  it('grows the bars from the left and stacks them top to bottom', () => {
    const model = horizontal()
    const [germany, usa] = model.bars
    expect(germany.rect.x).toBeCloseTo(0)
    expect(usa.rect.width).toBeCloseTo(model.plotWidth * 0.95)
    expect(usa.rect.y).toBeGreaterThan(germany.rect.y)
    expect(usa.rect.y - (germany.rect.y + germany.rect.height)).toBeCloseTo(8)
    expect(usa.rect.end).toBe('right')
  })

  it('puts the category names on the y axis and the values on the x axis', () => {
    const model = horizontal()
    expect(model.yTicks.map(tick => tick.label)).toEqual(['Germany', 'USA', 'France'])
    expect(model.yTicks[0].y).toBeCloseTo(model.bars[0].rect.y + model.bars[0].rect.height / 2)
    expect(model.xTicks[0]).toEqual({ x: 0, lines: ['0'] })
    expect(model.xTicks[model.xTicks.length - 1]).toEqual({ x: model.plotWidth, lines: ['100'] })
  })

  it('sizes the category axis to its widest label and trims long names', () => {
    const short = horizontal()
    const long = horizontal({ items: [{ name: 'United States of America', value: 1 }] })
    expect(long.plotLeft).toBeGreaterThan(short.plotLeft)
    expect(long.yTicks[0].label).toBe('United States o…')
    const untrimmed = horizontal({ trimYAxisTicks: false, items: [{ name: 'United States of America', value: 1 }] })
    expect(untrimmed.yTicks[0].label).toBe('United States of America')
  })

  it('formats category names with the y formatter and values with the x formatter', () => {
    const model = horizontal({
      yAxisTickFormatting: value => `# ${value}`,
      xAxisTickFormatting: value => `${value} m`,
    })
    expect(model.yTicks[0].label).toBe('# Germany')
    expect(model.xTicks[0].lines).toEqual(['0 m'])
  })

  it('puts the data label right of the bar and reserves room at the right edge', () => {
    const plain = horizontal()
    const model = horizontal({ showDataLabel: true })
    const bar = model.bars[1]
    expect(bar.label).toMatchObject({ text: '95', anchor: 'start', baseline: 'central' })
    expect(bar.label!.x).toBeGreaterThan(bar.rect.x + bar.rect.width)
    expect(model.plotWidth).toBeLessThan(plain.plotWidth)
  })

  it('grows negative values to the left of the zero line', () => {
    const model = horizontal({
      roundDomains: false,
      items: [
        { name: 'A', value: 50 },
        { name: 'B', value: -50 },
      ],
    })
    expect(model.bars[1].rect.x).toBeCloseTo(0)
    expect(model.bars[1].rect.end).toBe('left')
    expect(model.bars[0].rect.x).toBeCloseTo(model.plotWidth / 2)
  })

  it('makes the pointer target span the plot width', () => {
    const model = horizontal()
    expect(model.bars[0].hit.width).toBe(model.plotWidth)
    expect(model.bars[0].hit.x).toBe(0)
  })

  it('puts the data label left of a negative bar', () => {
    const model = horizontal({
      roundDomains: false,
      showDataLabel: true,
      items: [
        { name: 'A', value: 50 },
        { name: 'B', value: -50 },
      ],
    })
    const bar = model.bars[1]
    expect(bar.label).toMatchObject({ anchor: 'end', baseline: 'central' })
    expect(bar.label!.text).toContain('50')
    expect(bar.label!.x).toBeLessThan(bar.rect.x)
  })

  it('keeps the label of the lowest negative bar inside the plot, clear of the category labels', () => {
    const model = horizontal({
      roundDomains: false,
      showDataLabel: true,
      items: [
        { name: 'A', value: 50 },
        { name: 'B', value: -50 },
      ],
    })
    const bar = model.bars[1]
    expect(bar.label!.x - bar.label!.text.length * 6).toBeGreaterThanOrEqual(0)
    expect(bar.rect.x).toBeGreaterThan(0)
  })

  it('shows fewer category labels and keeps the 24 unit targets with many bars', () => {
    const items = Array.from({ length: 60 }, (_, index) => ({ name: `Category ${index}`, value: index }))
    const model = horizontal({ items, height: 200 })
    expect(model.yTicks.length).toBeLessThan(60)
    expect(model.yTicks.length).toBeGreaterThan(0)
    expect(model.bars[5].hit.height).toBe(24)
    expect(model.bars[5].hit.width).toBe(model.plotWidth)
  })

  it('picks the bar nearest to the pointer when the targets of thin bars overlap', () => {
    const items = Array.from({ length: 40 }, (_, index) => ({ name: String(index), value: index + 1 }))
    const model = horizontal({ items, height: 200 })
    const bar = model.bars[10]
    const center = bar.rect.y + bar.rect.height / 2
    const covering = model.bars[11].hit
    expect(covering.y).toBeLessThan(center)
    expect(getNearestBarIndex(model, 11, (center - covering.y) / covering.height)).toBe(10)
    expect(getNearestBarIndex(model, 11, 0.5)).toBe(11)
  })

  it('keeps the bar under the pointer when the targets do not overlap', () => {
    const model = horizontal()
    expect(getNearestBarIndex(model, 1, 0.01)).toBe(1)
    expect(getNearestBarIndex(model, 1, 0.99)).toBe(1)
  })
})
