import { hasValue } from '@utils'

/** `value` arrives as a string when set as an attribute — numeric strings count as numbers. */
function toNumber(value: number | string | undefined): number | undefined {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
  return undefined
}

/** The text shown in the badge: numbers above `max` become `${max}+`, numbers follow the DS locale. */
export function formatBadgeValue(value: number | string | undefined, max: number, language?: string): string {
  if (!hasValue(value)) return ''
  const n = toNumber(value)
  if (n === undefined) return String(value)
  const format = new Intl.NumberFormat(language)
  return n > max ? `${format.format(max)}+` : format.format(n)
}

/** A badge without content (no value, no icon) is a dot. `done` always shows a check. */
export function isBadgeDot(value: number | string | undefined, icon: string, color: string | undefined): boolean {
  return !hasValue(value) && !hasValue(icon) && color !== 'done'
}

/** The only colors a bare dot may use; others warn (they still render). */
export const DOT_COLORS: readonly string[] = ['danger', 'primary', 'info', 'success']

/**
 * A badge needs a `label` unless its visible text says it all: a text value is the content, and a number in an
 * ordered-list step is announced by the `<ol>`. Dot, icon-only, `done` and `invalid` (no value) always need one.
 */
export function needsLabelWarning(value: number | string | undefined, label: string, isListStep: boolean): boolean {
  if (hasValue(label)) return false
  if (hasValue(value)) return toNumber(value) !== undefined && !isListStep
  return true
}
