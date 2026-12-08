import { describe, expect, it } from 'vitest'
import {
  createXLabelFormatter,
  createYLabelFormatter,
  formatNumberTick,
  formatTimeTick,
  formatTooltipValue,
  formatTooltipXValue,
  trimLabel,
} from '../chart.format'

const intlNumber = (locale: string, digits: number, value: number) =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)

describe('number formatting (S7)', () => {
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

describe('date formatting (S7)', () => {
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

describe('label helpers (S7)', () => {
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
