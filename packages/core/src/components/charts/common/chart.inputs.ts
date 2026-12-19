import type { ChartActiveEntry, ChartColorScheme, ChartCustomColor } from './chart.interfaces'
import { CHART_SCHEME_PRESETS, isSchemeName } from './chart.colors'
import { isActiveEntryList, isColorScheme, isCustomColorList, isViewTuple, parseJsonProp } from './chart.props'

export type ChartWarn = (message: string) => void
export type ChartCustomColors = ChartCustomColor[] | ((name: string) => string)

/** Parses the `view` prop: a `[width, height]` tuple or its JSON string. */
export const parseView = (
  value: [number, number] | string | undefined,
  warn: ChartWarn,
): [number, number] | undefined =>
  parseJsonProp<[number, number] | undefined>(value, 'view', undefined, warn, isViewTuple)

/** Parses the `scheme` prop: a preset name, a `{ domain }` object or its JSON string. */
export const parseScheme = (
  value: ChartColorScheme | string | undefined,
  warn: ChartWarn,
): ChartColorScheme | undefined => {
  const name = typeof value === 'string' ? value.trim() : undefined
  if (isSchemeName(name)) return CHART_SCHEME_PRESETS[name]
  return parseJsonProp<ChartColorScheme | undefined>(value, 'scheme', undefined, warn, isColorScheme)
}

/** Parses the `customColors` prop: a `[{ name, value }]` list, its JSON string, or a function. */
export const parseCustomColors = (
  value: ChartCustomColors | string | undefined,
  warn: ChartWarn,
): ChartCustomColors | undefined =>
  parseJsonProp<ChartCustomColors | undefined>(
    value,
    'customColors',
    undefined,
    warn,
    parsed => typeof parsed === 'function' || isCustomColorList(parsed),
  )

/** Parses the `activeEntries` prop: a `[{ name }]` list or its JSON string. */
export const parseActiveEntries = (
  value: ChartActiveEntry[] | string | undefined,
  warn: ChartWarn,
): ChartActiveEntry[] => parseJsonProp<ChartActiveEntry[]>(value, 'activeEntries', [], warn, isActiveEntryList)

/** Logs once per data change when names repeat, because entries with one name share color, highlight and events. */
export const warnDuplicateNames = (items: { name: string }[], noun: string, warn: ChartWarn): void => {
  const names = items.map(item => item.name)
  const duplicates = [...new Set(names.filter((name, index) => names.indexOf(name) !== index))]
  if (duplicates.length === 0) return
  warn(
    `"data" has more than one ${noun} named ${duplicates.map(name => `"${name}"`).join(', ')}. They share color, highlight and events.`,
  )
}
