/**
 * Clamps `value` into `[min, max]`. Degrades sanely when `min > max` by
 * treating the effective range as `[min(min, max), max(min, max)]`.
 */
export function clampValue(value: number, min: number, max: number): number {
  const lower = Math.min(min, max)
  const upper = Math.max(min, max)
  return Math.min(Math.max(value, lower), upper)
}

/**
 * Resolves the initial value: a range input can never be empty, so an unset
 * (`NaN`, this codebase's "empty number" sentinel — see `isValueEmpty`) value
 * defaults to `min`.
 */
export function resolveInitialValue(value: number, min: number): number {
  return isNaN(value) ? min : value
}

/**
 * Derives the decimal precision implied by a `step` value, so noUiSlider's
 * `format.to` can round away the floating-point noise its internal
 * percentage-based math otherwise produces. `"any"` (continuous mode) falls
 * back to a small fixed precision rather than pretending to be exact.
 */
export function decimalsFromStep(step: string): number {
  if (step === 'any') return 2
  const [, fraction = ''] = step.split('.')
  return fraction.length
}

function decimalsOf(n: number): number {
  const [, fraction = ''] = String(n).split('.')
  return fraction.length
}

/**
 * Snaps `value` to the nearest step counted from `min`, the way noUiSlider
 * positions its handle. Never leaves `[min, max]`. `min` and `max` are always
 * valid, even when `max` is not on the step grid. Idempotent: snapping a
 * snapped value returns it unchanged. `"any"` and non-positive or non-numeric
 * steps leave the value untouched.
 */
export function snapToStep(value: number, min: number, max: number, step: string): number {
  const size = Number(step)
  if (step === 'any' || !Number.isFinite(size) || size <= 0) return value

  const lower = Math.min(min, max)
  const upper = Math.max(min, max)
  if (value >= upper) return upper
  const precision = Math.max(decimalsFromStep(step), decimalsOf(lower))
  const at = (n: number) => Number((lower + n * size).toFixed(precision))
  let last = Math.floor((upper - lower) / size)
  if (at(last + 1) <= upper) last += 1
  if (at(last) > upper) last -= 1
  const n = Math.min(Math.max(0, Math.round((value - lower) / size)), last)
  return at(n)
}

/**
 * Clamps `value` into `[min, max]`, then snaps it to `step`.
 */
export function normalizeValue(value: number, min: number, max: number, step: string): number {
  return snapToStep(clampValue(value, min, max), min, max, step)
}
