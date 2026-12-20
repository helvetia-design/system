import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createTryFormat,
  createXLabelFormatter,
  createYLabelFormatter,
  formatNumberTick,
  formatTimeTick,
  formatTooltipDate,
  YEAR_GROUPING,
  formatTooltipValue,
  formatTooltipXValue,
  toCellName,
  trimLabel,
} from '../chart.format'

const intlNumber = (locale: string, digits: number, value: number) =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)

describe('number formatting', () => {
  it('formats ticks with the digits the step needs', () => {
    expect(formatNumberTick(1234.5, 0.5, 'en-US')).toBe('1,234.5')
    expect(formatNumberTick(1500, 500, 'en-US')).toBe('1,500')
    expect(formatNumberTick(0.25, 0.05, 'en-US')).toBe('0.25')
  })

  it('follows the language and region', () => {
    expect(formatNumberTick(1234.5, 0.5, 'de-CH')).toBe(intlNumber('de-CH', 1, 1234.5))
    expect(formatNumberTick(1234.5, 0.5, 'de-CH')).not.toBe(formatNumberTick(1234.5, 0.5, 'en-US'))
  })

  it('keeps the fr-CH workaround of formatLocaleNumber', () => {
    expect(formatNumberTick(1234.5, 0.5, 'fr-CH')).toBe(formatNumberTick(1234.5, 0.5, 'de-CH'))
  })

  it('formats tooltip values with plain Intl defaults', () => {
    expect(formatTooltipValue(1234.5678, 'en-US')).toBe('1,234.568')
  })

  it('formats linear x values like the axis, so a year is not grouped', () => {
    expect(formatTooltipXValue(2016, 'en-US')).toBe('2016')
    expect(formatTooltipXValue(2016, 'de-CH')).toBe('2016')
    expect(formatTooltipXValue(12345, 'en-US')).toBe('12,345')
    expect(formatTooltipXValue(2016.5, 'en-US')).toBe('2016.5')
  })
})

describe('date formatting', () => {
  it('picks the format from the boundary level of the tick', () => {
    expect(formatTimeTick(new Date(2024, 0, 1), 'en-US')).toBe('2024')
    expect(formatTimeTick(new Date(2024, 1, 1), 'en-US')).toBe('Feb')
    expect(formatTimeTick(new Date(2024, 1, 5), 'en-US')).toBe('Feb 5')
    expect(formatTimeTick(new Date(2024, 1, 5, 14, 30), 'en-US')).toBe(
      new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(2024, 1, 5, 14, 30)),
    )
  })

  it('follows the language and region', () => {
    expect(formatTimeTick(new Date(2024, 1, 5), 'de-CH')).toBe(
      new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'short' }).format(new Date(2024, 1, 5)),
    )
  })
})

describe('label helpers', () => {
  it('trims long labels to the maximum length', () => {
    expect(trimLabel('abcdefghijklmnopqrstuvwxyz', 16)).toBe('abcdefghijklmno…')
    expect(trimLabel('short', 16)).toBe('short')
  })

  it('lets a formatter prop override the Intl default for x and y', () => {
    const x = createXLabelFormatter({ scaleType: 'linear', locale: 'en-US', step: 1, override: v => `x${v}` })
    const y = createYLabelFormatter({ locale: 'en-US', step: 1, override: v => `y${v}` })
    expect(x(3)).toBe('x3')
    expect(y(4)).toBe('y4')
  })

  it('uses Intl by default and the raw name for ordinal x', () => {
    const linear = createXLabelFormatter({ scaleType: 'linear', locale: 'en-US', step: 1000 })
    const ordinal = createXLabelFormatter({ scaleType: 'ordinal', locale: 'en-US' })
    expect(linear(20000)).toBe('20,000')
    expect(ordinal('Jan')).toBe('Jan')
  })

  it('does not group four-digit x ticks so years read 2010, but groups from five digits', () => {
    const x = createXLabelFormatter({ scaleType: 'linear', locale: 'de-CH', step: 1 })
    const y = createYLabelFormatter({ locale: 'de-CH', step: 1 })
    expect(x(2010)).toBe('2010')
    expect(x(10000)).toMatch(/^10['’]000$/)
    expect(y(2010)).toMatch(/^2['’]010$/)
  })
})

describe('year grouping', () => {
  it('exports one shared grouping option', () => {
    expect(YEAR_GROUPING).toEqual({ useGrouping: 'min2' })
  })

  it('does not group years but groups larger values in de-CH', () => {
    expect(formatNumberTick(2024, 1, 'de-CH', true)).toBe('2024')
    expect(formatNumberTick(12024, 1, 'de-CH', true)).toBe(new Intl.NumberFormat('de-CH').format(12024))
    expect(formatTooltipXValue(2024, 'de-CH')).toBe('2024')
    expect(formatTooltipXValue(12024, 'de-CH')).toBe(new Intl.NumberFormat('de-CH').format(12024))
  })
})

describe('formatter cache', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('constructs Intl.NumberFormat once per locale and options', () => {
    const Original = Intl.NumberFormat
    const spy = vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (locale?: string, options?: object) {
      return new Original(locale, options)
    } as unknown as typeof Intl.NumberFormat)
    formatTooltipValue(1, 'de-CH')
    const afterFirst = spy.mock.calls.length
    formatTooltipValue(2, 'de-CH')
    expect(spy.mock.calls.length).toBe(afterFirst)
    formatTooltipValue(3, 'fr-CH')
    expect(spy.mock.calls.length).toBe(afterFirst)
    spy.mockRestore()
  })

  it('constructs Intl.DateTimeFormat once per locale and options', () => {
    const date = new Date(2024, 0, 15)
    const Original = Intl.DateTimeFormat
    const spy = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (locale?: string, options?: object) {
      return new Original(locale, options)
    } as unknown as typeof Intl.DateTimeFormat)
    formatTooltipDate(date, 'en-GB', false)
    const afterFirst = spy.mock.calls.length
    formatTooltipDate(date, 'en-GB', false)
    formatTooltipDate(new Date(2025, 5, 1), 'en-GB', false)
    expect(spy.mock.calls.length).toBe(afterFirst)
    spy.mockRestore()
  })

  it('keeps distinct options apart', () => {
    expect(formatTooltipDate(new Date(2024, 0, 15, 9, 5), 'en-GB', true)).not.toBe(
      formatTooltipDate(new Date(2024, 0, 15, 9, 5), 'en-GB', false),
    )
    expect(formatTooltipValue(1234.5678, 'en-US')).toBe('1,234.568')
  })
})

describe('createTryFormat', () => {
  it('returns the formatter result as a string, and an empty string for null', () => {
    const tryFormat = createTryFormat(() => undefined)
    expect(tryFormat('f', (value: number) => value * 2, 4)).toBe('8')
    expect(tryFormat('f', () => null, 4)).toBe('')
  })

  it('returns undefined when the formatter throws and logs once per label', () => {
    const log = vi.fn()
    const tryFormat = createTryFormat(log)
    const failing = () => {
      throw new Error('boom')
    }
    expect(tryFormat('tooltipFormatting', failing, 1)).toBeUndefined()
    expect(tryFormat('tooltipFormatting', failing, 2)).toBeUndefined()
    expect(tryFormat('yAxisTickFormatting', failing, 3)).toBeUndefined()
    expect(log).toHaveBeenCalledTimes(2)
    expect(log.mock.calls[0][0]).toContain('"tooltipFormatting" threw')
  })
})

describe('toCellName', () => {
  it('joins the lines of a custom tooltip with commas', () => {
    expect(toCellName('Germany\n  40 %\nUp 3')).toBe('Germany, 40 %, Up 3')
    expect(toCellName('Germany')).toBe('Germany')
  })
})
