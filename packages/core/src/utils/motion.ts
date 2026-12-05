// Mirrors the alias Duration steps in Base.tokens.json (kept by hand, no code generation).
export type MotionDuration = 'instant' | 'fast' | 'base' | 'moderate' | 'slow' | 'slower'

/**
 * Effective duration in ms of an alias motion token as resolved on `el`, so JS waits match the CSS
 * transition, including the reduced-motion switch in the token CSS. 0 on the server, when the
 * tokens aren't loaded, or when the value can't be parsed. `step` may also be a custom property
 * (`--_x`) to read a component's effective local duration, overrides included.
 */
export const motionDurationMs = (el: Element, step: MotionDuration | `--${string}`): number => {
  if (typeof window === 'undefined' || !el) return 0
  const value = getComputedStyle(el)
    .getPropertyValue(step.startsWith('--') ? step : `--ds-alias-motion-duration-${step}`)
    .trim()
  const match = /^(\d*\.?\d+)(ms|s)$/.exec(value)
  if (!match) return 0
  return Number(match[1]) * (match[2] === 's' ? 1000 : 1)
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Programmatic scroll behaviour that honours reduced motion. */
export const scrollBehavior = (): ScrollBehavior => (prefersReducedMotion() ? 'auto' : 'smooth')
