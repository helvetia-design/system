import { timeDay, timeMinute, timeMonth, timeYear } from 'd3-time'
import type { ChartScaleType, ChartXFormatter, ChartXValue, ChartYFormatter } from './chart.interfaces'

/** Swiss French uses non-standard number formatting, so it follows de-CH (same workaround as `formatLocaleNumber`). */
const numberLocale = (locale: string): string => (locale === 'fr-CH' ? 'de-CH' : locale)

export const formatNumberTick = (value: number, step: number, locale: string, ungroupedYears = false): string => {
  const digits = step > 0 && step < 1 ? Math.min(20, Math.max(0, -Math.floor(Math.log10(step)))) : 0
  return new Intl.NumberFormat(numberLocale(locale), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    ...(ungroupedYears ? { useGrouping: 'min2' as unknown as boolean } : {}),
  }).format(value)
}

export const formatTooltipValue = (value: number, locale: string): string =>
  new Intl.NumberFormat(numberLocale(locale)).format(value)

export const formatTooltipXValue = (value: number, locale: string): string =>
  new Intl.NumberFormat(numberLocale(locale), { useGrouping: 'min2' as unknown as boolean }).format(value)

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
  return new Intl.DateTimeFormat(locale, options).format(date)
}

export const formatTooltipDate = (date: Date, locale: string, withTime: boolean): string =>
  new Intl.DateTimeFormat(
    locale,
    withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' },
  ).format(date)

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
