// Not `@utils`: the barrel pulls in `@helvetia-design/tokens`, which does not resolve under Vitest.
import { toNumberLocale } from '../../../utils/number'
import { timeDay, timeMinute, timeMonth, timeYear } from 'd3-time'
import type { ChartScaleType, ChartXFormatter, ChartXValue, ChartYFormatter } from './chart.interfaces'

// `min2` is missing from the es2020 lib typings, every supported browser accepts it.
export const YEAR_GROUPING: Intl.NumberFormatOptions = { useGrouping: 'min2' as unknown as boolean }

const numberFormats = new Map<string, Intl.NumberFormat>()
const dateFormats = new Map<string, Intl.DateTimeFormat>()

const getNumberFormat = (locale: string, options: Intl.NumberFormatOptions = {}): Intl.NumberFormat => {
  const resolved = toNumberLocale(locale)
  const key = `${resolved}|${JSON.stringify(options)}`
  let format = numberFormats.get(key)
  if (!format) {
    format = new Intl.NumberFormat(resolved, options)
    numberFormats.set(key, format)
  }
  return format
}

const getDateFormat = (locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => {
  const key = `${locale}|${JSON.stringify(options)}`
  let format = dateFormats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options)
    dateFormats.set(key, format)
  }
  return format
}

export const formatNumberTick = (value: number, step: number, locale: string, ungroupedYears = false): string => {
  const digits = step > 0 && step < 1 ? Math.min(20, Math.max(0, -Math.floor(Math.log10(step)))) : 0
  return getNumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    ...(ungroupedYears ? YEAR_GROUPING : {}),
  }).format(value)
}

export const formatTooltipValue = (value: number, locale: string): string => getNumberFormat(locale).format(value)

/** A custom tooltip text as one line, for the accessible name of a grid cell. */
export const toCellName = (tooltip: string): string => tooltip.replace(/\s*\n\s*/g, ', ')

export const formatTooltipXValue = (value: number, locale: string): string =>
  getNumberFormat(locale, YEAR_GROUPING).format(value)

export const formatTimeTick = (date: Date, locale: string): string => {
  let options: Intl.DateTimeFormatOptions
  if (timeMinute.floor(date) < date) {
    options = { minute: '2-digit', second: '2-digit' }
  } else if (timeDay.floor(date) < date) {
    options = { hour: 'numeric', minute: '2-digit' }
  } else if (timeMonth.floor(date) < date) {
    options = { day: 'numeric', month: 'short' }
  } else if (timeYear.floor(date) < date) {
    options = { month: 'short' }
  } else {
    options = { year: 'numeric' }
  }
  return getDateFormat(locale, options).format(date)
}

export const formatTooltipDate = (date: Date, locale: string, withTime: boolean): string =>
  getDateFormat(locale, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }).format(date)

export const trimLabel = (label: string, maxLength: number): string =>
  label.length <= maxLength ? label : `${label.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`

export interface ChartXFormatterOptions {
  scaleType: Exclude<ChartScaleType, 'auto'>
  locale: string
  step?: number
  override?: ChartXFormatter
}

export const createXLabelFormatter =
  ({ scaleType, locale, step = 1, override }: ChartXFormatterOptions): ChartXFormatter =>
  (value: ChartXValue) => {
    if (override) return override(value)
    if (scaleType === 'time') return formatTimeTick(value instanceof Date ? value : new Date(value), locale)
    if (scaleType === 'linear') return formatNumberTick(Number(value), step, locale, true)
    return String(value)
  }

export const createYLabelFormatter =
  ({ locale, step = 1, override }: { locale: string; step?: number; override?: ChartYFormatter }): ChartYFormatter =>
  (value: number) =>
    override ? override(value) : formatNumberTick(value, step, locale)

export type TryFormat = <A>(label: string, formatter: (argument: A) => unknown, argument: A) => string | undefined

/** Returns a guarded formatter call: a formatter that throws yields `undefined` and logs once per `label`. */
export const createTryFormat = (log: (message: string) => void): TryFormat => {
  const warned = new Set<string>()
  return (label, formatter, argument) => {
    try {
      return String(formatter(argument) ?? '')
    } catch (error) {
      if (!warned.has(label)) {
        warned.add(label)
        log(`"${label}" threw, using the default text instead: ${String(error)}`)
      }
      return undefined
    }
  }
}
