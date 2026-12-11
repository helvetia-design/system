import Big from 'big.js'

export function clampValue(value: number, min: number, max: number): number {
  const lower = Math.min(min, max)
  const upper = Math.max(min, max)
  if (Number.isNaN(value)) return lower
  if (value < lower) return lower
  if (value > upper) return upper
  return value
}

export function stepPlus(value: number, step: number): number {
  return new Big(value).plus(step).toNumber()
}

export function stepMinus(value: number, step: number): number {
  return new Big(value).minus(step).toNumber()
}
