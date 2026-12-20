import { describe, expect, it } from 'vitest'
import { createTryFormat } from '../../common/chart.format'
import type { BarChartItem, BarChartSeries } from '../bar-chart.interfaces'
import {
  buildBarChartModel,
  getBarAt,
  getBarCell,
  getNearestBarCell,
  type BarChartModelInput,
} from '../bar-chart.model'

const ITEMS = [
  { name: 'Germany', value: 40 },
  { name: 'USA', value: 95 },
  { name: 'France', value: 20 },
]

type Overrides = Partial<BarChartModelInput> & { items?: BarChartItem[] }

/** A plain item list by default. Pass `series` and `multi` for series data. */
const input = ({ items = ITEMS, ...overrides }: Overrides = {}): BarChartModelInput => ({
  width: 600,
  height: 400,
  series: [{ name: '', series: items }],
  multi: false,
  variant: 'grouped',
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
  barRatio: 0.5,
  barMaxSize: 1000,
  barRadius: 4,
  resolveColor: color => color,
  labelTones: { default: '#000d6e', inverted: '#ffffff' },
  tryFormat: createTryFormat(() => undefined),
  metricsVersion: 0,
  ...overrides,
})

describe('buildBarChartModel, vertical', () => {
  it('draws one bar per item, in data order, each taking the bar ratio of its slot', () => {
    const model = buildBarChartModel(input())
    expect(model.bars.map(bar => bar.name)).toEqual(['Germany', 'USA', 'France'])
    const slot = model.plotWidth / 3
    const [first, second] = model.bars
    expect(first.rect.width).toBeCloseTo(slot / 2)
    expect(first.rect.x).toBeCloseTo(slot / 4)
    expect(second.rect.x - first.rect.x).toBeCloseTo(slot)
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
    expect(model.categories[5].hit.width).toBe(24)
    expect(model.categories[5].hit.height).toBe(model.plotHeight)
  })

  it('picks the bar nearest to the pointer when the targets of thin bars overlap', () => {
    const items = Array.from({ length: 40 }, (_, index) => ({ name: String(index), value: index + 1 }))
    const model = buildBarChartModel(input({ items, width: 320 }))
    const bar = model.bars[10]
    const center = bar.rect.x + bar.rect.width / 2
    const covering = model.categories[11].hit
    expect(covering.x).toBeLessThan(center)
    expect(getBarAt(model, 11, (center - covering.x) / covering.width, 0.5)).toBe(10)
    expect(getBarAt(model, 11, 0.5, 0.5)).toBe(11)
  })

  it('keeps the bar under the pointer when the targets do not overlap', () => {
    const model = buildBarChartModel(input())
    expect(getBarAt(model, 1, 0.01, 0.5)).toBe(1)
    expect(getBarAt(model, 1, 0.99, 0.5)).toBe(1)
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
    expect(rotated.xAngle).toBe(-90)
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

  it('gives every bar of an item list the first color, from the palette or the scheme, and a custom color by name', () => {
    expect(buildBarChartModel(input()).bars.map(bar => bar.color)).toEqual(['p1', 'p1', 'p1'])
    expect(buildBarChartModel(input({ scheme: { domain: ['s1', 's2'] } })).bars.map(bar => bar.color)).toEqual([
      's1',
      's1',
      's1',
    ])
    const custom = buildBarChartModel(input({ customColors: [{ name: 'USA', value: 'red' }] }))
    expect(custom.bars.map(bar => bar.color)).toEqual(['p1', 'red', 'p1'])
  })

  it('has no legend entries and highlights by category name for an item list', () => {
    const model = buildBarChartModel(input())
    expect(model.entries).toEqual([])
    expect(model.bars.map(bar => bar.activeName)).toEqual(['Germany', 'USA', 'France'])
    expect(model.rows).toEqual([{ seriesIndex: 0, series: '', bars: [0, 1, 2] }])
  })

  it('puts the zero line at the plot bottom for positive values', () => {
    const model = buildBarChartModel(input())
    expect(model.zero).toBeCloseTo(model.plotHeight)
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
  const horizontal = (overrides: Overrides = {}) =>
    buildBarChartModel(input({ orientation: 'horizontal', ...overrides }))

  it('grows the bars from the left and stacks them top to bottom', () => {
    const model = horizontal()
    const [germany, usa] = model.bars
    expect(germany.rect.x).toBeCloseTo(0)
    expect(usa.rect.width).toBeCloseTo(model.plotWidth * 0.95)
    expect(usa.rect.y).toBeGreaterThan(germany.rect.y)
    expect(usa.rect.y - germany.rect.y).toBeCloseTo(model.plotHeight / 3)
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
    expect(model.categories[0].hit.width).toBe(model.plotWidth)
    expect(model.categories[0].hit.x).toBe(0)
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
    expect(model.categories[5].hit.height).toBe(24)
    expect(model.categories[5].hit.width).toBe(model.plotWidth)
  })

  it('picks the bar nearest to the pointer when the targets of thin bars overlap', () => {
    const items = Array.from({ length: 40 }, (_, index) => ({ name: String(index), value: index + 1 }))
    const model = horizontal({ items, height: 200 })
    const bar = model.bars[10]
    const center = bar.rect.y + bar.rect.height / 2
    const covering = model.categories[11].hit
    expect(covering.y).toBeLessThan(center)
    expect(getBarAt(model, 11, 0.5, (center - covering.y) / covering.height)).toBe(10)
    expect(getBarAt(model, 11, 0.5, 0.5)).toBe(11)
  })

  it('keeps the bar under the pointer when the targets do not overlap', () => {
    const model = horizontal()
    expect(getBarAt(model, 1, 0.5, 0.01)).toBe(1)
    expect(getBarAt(model, 1, 0.5, 0.99)).toBe(1)
  })
})

const SERIES: BarChartSeries[] = [
  {
    name: 'Motor',
    series: [
      { name: '2020', value: 40 },
      { name: '2021', value: 60 },
    ],
  },
  {
    name: 'Home',
    series: [
      { name: '2020', value: 20 },
      { name: '2021', value: 30 },
    ],
  },
]

const multi = (overrides: Overrides = {}) =>
  buildBarChartModel(input({ series: SERIES, multi: true, roundDomains: false, ...overrides }))

describe('buildBarChartModel, grouped series', () => {
  it('draws the bars of a category side by side without a gap, the group taking the bar ratio', () => {
    const model = multi()
    const slot = model.plotWidth / 2
    const [motor, home] = model.bars
    expect(model.bars.map(bar => [bar.name, bar.series])).toEqual([
      ['2020', 'Motor'],
      ['2020', 'Home'],
      ['2021', 'Motor'],
      ['2021', 'Home'],
    ])
    expect(motor.rect.width).toBeCloseTo(slot / 4)
    expect(home.rect.x).toBeCloseTo(motor.rect.x + motor.rect.width)
    expect(motor.rect.x).toBeCloseTo(slot / 4)
    expect(model.valueDomain).toEqual([0, 60])
  })

  it('caps the thickness of one bar, not of the group', () => {
    const model = multi({ barMaxSize: 10 })
    expect(model.bars[0].rect.width).toBe(10)
    expect(model.bars[1].rect.x).toBeCloseTo(model.bars[0].rect.x + 10)
  })

  it('colors by series, lists the series in the legend and highlights by series name', () => {
    const model = multi()
    expect(model.bars.map(bar => bar.color)).toEqual(['p1', 'p2', 'p1', 'p2'])
    expect(model.entries).toEqual([
      { name: 'Motor', color: 'p1', marker: 'circle', markerFilled: true },
      { name: 'Home', color: 'p2', marker: 'circle', markerFilled: true },
    ])
    expect(model.bars.map(bar => bar.activeName)).toEqual(['Motor', 'Home', 'Motor', 'Home'])
  })

  it('takes a custom color for a series and lets a category color win', () => {
    const model = multi({
      customColors: [
        { name: 'Home', value: 'green' },
        { name: '2021', value: 'red' },
      ],
    })
    expect(model.bars.map(bar => bar.color)).toEqual(['p1', 'green', 'red', 'red'])
    expect(model.entries[1].color).toBe('green')
  })

  it('takes the categories from every series and leaves the slot of a missing value empty', () => {
    const model = multi({
      series: [SERIES[0], { name: 'Home', series: [{ name: '2022', value: 5 }] }],
    })
    expect(model.categories.map(category => category.name)).toEqual(['2020', '2021', '2022'])
    expect(model.categories.map(category => category.bars)).toEqual([[0], [1], [2]])
    const slot = model.plotWidth / 3
    expect(model.bars[2].rect.x).toBeCloseTo(2 * slot + slot / 4 + model.bars[2].rect.width)
  })

  it('has one grid row per series and finds the cell of the same category in another row', () => {
    const model = multi()
    expect(model.rows.map(row => row.bars)).toEqual([
      [0, 2],
      [1, 3],
    ])
    expect(getBarCell(model, 3)).toEqual({ row: 1, cell: 1 })
    expect(getNearestBarCell(model, 0, 1, 1)).toBe(1)
  })

  it('picks the bar of the group that is nearest to the pointer', () => {
    const model = multi()
    const { hit } = model.categories[0]
    const [motor, home] = model.bars
    const at = (bar: typeof motor) => (bar.rect.x + bar.rect.width / 2 - hit.x) / hit.width
    expect(getBarAt(model, 0, at(motor), 0.9)).toBe(0)
    expect(getBarAt(model, 0, at(home), 0.9)).toBe(1)
  })
})

describe('buildBarChartModel, stacked series', () => {
  const stacked = (overrides: Overrides = {}) => multi({ variant: 'stacked', ...overrides })

  it('stacks the bars of a category and sizes the value axis to the totals', () => {
    const model = stacked()
    const [motor, home] = model.bars
    expect(model.valueDomain).toEqual([0, 90])
    expect(motor.rect.x).toBeCloseTo(home.rect.x)
    expect(motor.rect.width).toBeCloseTo(model.plotWidth / 4)
    expect(motor.rect.y + motor.rect.height).toBeCloseTo(model.plotHeight)
    expect(home.rect.y + home.rect.height).toBeCloseTo(motor.rect.y)
  })

  it('rounds only the outer segment of a stack', () => {
    const model = stacked()
    expect(model.bars[0].path).not.toContain('A')
    expect(model.bars[1].path).toContain('A')
  })

  it('stacks negative values down from the zero line', () => {
    const model = stacked({
      series: [
        { name: 'A', series: [{ name: 'x', value: 10 }] },
        { name: 'B', series: [{ name: 'x', value: -10 }] },
        { name: 'C', series: [{ name: 'x', value: -10 }] },
      ],
    })
    const [up, down, lower] = model.bars
    expect(model.valueDomain).toEqual([-20, 10])
    expect(down.rect.y).toBeCloseTo(up.rect.y + up.rect.height)
    expect(lower.rect.y).toBeCloseTo(down.rect.y + down.rect.height)
    expect(up.path).toContain('A')
    expect(down.path).not.toContain('A')
    expect(lower.path).toContain('A')
    expect(model.zero).toBeCloseTo(model.plotHeight / 3)
  })

  it('picks the segment under the pointer', () => {
    const model = stacked()
    const { hit } = model.categories[0]
    const [motor, home] = model.bars
    const at = (bar: typeof motor) => (bar.rect.y + bar.rect.height / 2 - hit.y) / hit.height
    expect(getBarAt(model, 0, 0.5, at(motor))).toBe(0)
    expect(getBarAt(model, 0, 0.5, at(home))).toBe(1)
    expect(getBarAt(model, 0, 0.5, 0)).toBe(1)
  })

  it('leaves out a label that does not fit into its segment', () => {
    const model = stacked({ showDataLabel: true, palette: ['#000d6e', '#1b5951'], height: 120 })
    expect(model.bars.every(bar => bar.label === undefined || bar.label.inside)).toBe(true)
    const tiny = stacked({ showDataLabel: true, palette: ['#000d6e', '#1b5951'], height: 60 })
    expect(tiny.bars.some(bar => bar.label === undefined)).toBe(true)
  })
})

describe('buildBarChartModel, data labels inside the bar', () => {
  const labelled = (overrides: Overrides = {}) =>
    buildBarChartModel(input({ showDataLabel: true, palette: ['#000d6e'], ...overrides }))

  it('puts the label upright into an upright bar, at the value end, in the inverted color on a dark fill', () => {
    const plain = buildBarChartModel(input())
    const model = labelled()
    const bar = model.bars[1]
    expect(bar.label).toMatchObject({ text: '95', inside: true, rotated: true, anchor: 'end', tone: 'inverted' })
    expect(bar.label!.y).toBeGreaterThan(bar.rect.y)
    expect(bar.label!.x).toBeCloseTo(bar.rect.x + bar.rect.width / 2)
    expect(model.plotTop).toBe(plain.plotTop)
  })

  it('takes the default text color on a light fill', () => {
    const model = labelled({ palette: ['#fae052'] })
    expect(model.bars[1].label).toMatchObject({ inside: true, tone: 'default' })
  })

  it('puts the label past the bar end when no text color has enough contrast on the fill', () => {
    const model = labelled({ palette: ['#e04a3a'] })
    expect(model.bars[1].label).toMatchObject({ inside: false, tone: 'default' })
  })

  it('puts the label past the bar end when the fill cannot be read, and reserves room for it', () => {
    const plain = buildBarChartModel(input())
    const model = labelled({ palette: ['var(--color)'] })
    expect(model.bars[1].label!.inside).toBe(false)
    expect(model.plotTop).toBeGreaterThan(plain.plotTop)
  })

  it('puts the label past the end of a bar that is too short for it', () => {
    const model = labelled({
      items: [
        { name: 'A', value: 100 },
        { name: 'B', value: 1 },
      ],
    })
    expect(model.bars[0].label!.inside).toBe(true)
    expect(model.bars[1].label).toMatchObject({ inside: false, rotated: false, anchor: 'middle' })
  })

  it('turns a label past the bar end upright when it is wider than its slot', () => {
    const items = Array.from({ length: 30 }, (_, index) => ({ name: String(index), value: 1000 + index }))
    const model = labelled({ items, width: 320, palette: ['var(--color)'] })
    expect(model.bars[0].label).toMatchObject({ inside: false, rotated: true, anchor: 'start' })
  })

  it('puts the label lying into a lying bar, at the value end', () => {
    const model = labelled({ orientation: 'horizontal' })
    const bar = model.bars[1]
    expect(bar.label).toMatchObject({ inside: true, rotated: false, anchor: 'end', tone: 'inverted' })
    expect(bar.label!.x).toBeLessThan(bar.rect.x + bar.rect.width)
  })
})
