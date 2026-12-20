import type {
  ChartActiveEntry,
  ChartBarItem,
  ChartBarSeries,
  ChartColorScheme,
  ChartCustomColor,
  ChartReferenceLine,
  ChartScaleType,
  ChartSeries,
  ChartXValue,
} from './chart.interfaces'

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

// `new Date('YYYY-MM-DD')` parses as UTC midnight, while ticks and labels use local time.
const parseDate = (raw: string | number): Date => {
  const match = typeof raw === 'string' ? DATE_ONLY.exec(raw) : null
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date(raw)
}

export const toXValue = (raw: ChartXValue, scaleType: ChartScaleType): ChartXValue => {
  if (scaleType !== 'time' || raw instanceof Date) return raw
  const date = parseDate(raw)
  return Number.isNaN(date.getTime()) ? raw : date
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isList = (value: unknown, check: (item: unknown) => boolean): boolean =>
  Array.isArray(value) && value.every(check)
const isXValue = (value: unknown): boolean =>
  typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)) || value instanceof Date

export const isSeriesList = (value: unknown): value is ChartSeries[] =>
  isList(
    value,
    entry =>
      isRecord(entry) &&
      typeof entry['name'] === 'string' &&
      isList(
        entry['series'],
        item =>
          isRecord(item) &&
          isXValue(item['name']) &&
          (item['value'] === null || item['value'] === undefined || typeof item['value'] === 'number') &&
          (item['min'] === undefined || typeof item['min'] === 'number') &&
          (item['max'] === undefined || typeof item['max'] === 'number'),
      ),
  )

export const isBarItemList = (value: unknown): value is ChartBarItem[] =>
  isList(
    value,
    item =>
      isRecord(item) &&
      typeof item['name'] === 'string' &&
      typeof item['value'] === 'number' &&
      Number.isFinite(item['value']),
  )

export const isBarSeriesList = (value: unknown): value is ChartBarSeries[] =>
  isList(value, entry => isRecord(entry) && typeof entry['name'] === 'string' && isBarItemList(entry['series']))

export const isActiveEntryList = (value: unknown): value is ChartActiveEntry[] =>
  isList(value, entry => isRecord(entry) && typeof entry['name'] === 'string')

export const isReferenceLineList = (value: unknown): value is ChartReferenceLine[] =>
  isList(value, entry => isRecord(entry) && typeof entry['name'] === 'string' && typeof entry['value'] === 'number')

export const isXTickList = (value: unknown): value is ChartXValue[] => isList(value, isXValue)

export const isNumberList = (value: unknown): value is number[] =>
  isList(value, item => typeof item === 'number' && Number.isFinite(item))

export const isViewTuple = (value: unknown): value is [number, number] =>
  Array.isArray(value) && value.length === 2 && isNumberList(value)

export const isColorScheme = (value: unknown): value is ChartColorScheme =>
  isRecord(value) && isList(value['domain'], item => typeof item === 'string')

export const isCustomColorList = (value: unknown): value is ChartCustomColor[] =>
  isList(value, entry => isRecord(entry) && typeof entry['name'] === 'string' && typeof entry['value'] === 'string')

/** Accepts a value or its JSON string. Invalid JSON or a wrong shape is reported through `warn` and yields `fallback`. */
export const parseJsonProp = <T>(
  value: T | string | undefined,
  propName: string,
  fallback: T,
  warn?: (message: string) => void,
  validate?: (parsed: unknown) => boolean,
): T => {
  if (value === undefined || value === null) return fallback
  let parsed: unknown = value
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value)
    } catch {
      warn?.(`"${propName}" is not valid JSON, ignoring it`)
      return fallback
    }
  }
  if (validate && !validate(parsed)) {
    warn?.(`"${propName}" has an unexpected shape, ignoring it`)
    return fallback
  }
  return parsed as T
}
