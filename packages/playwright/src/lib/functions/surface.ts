import { Locator, expect } from '@playwright/test'

const read = (el: Locator, properties: string[]) =>
  el.evaluate((node, props) => props.map(p => `${p}: ${getComputedStyle(node).getPropertyValue(p).trim()}`), properties)

/**
 * Parity check for the inverted surface (ADR 0045): `actual` (a child inside a dark surface) must
 * compute the same `properties` as `expected` (the same child with explicit `inverted`).
 * Compares computed values, so no test hardcodes a color.
 */
export async function expectSameComputedStyle(actual: Locator, expected: Locator, properties: string[]) {
  await expect
    .poll(async () => {
      const [a, e] = await Promise.all([read(actual, properties), read(expected, properties)])
      return a.filter((v, i) => v !== e[i])
    })
    .toEqual([])
}

/** The opposite of `expectSameComputedStyle`: at least one of `properties` differs. */
export async function expectDifferentComputedStyle(actual: Locator, expected: Locator, properties: string[]) {
  await expect
    .poll(async () => {
      const [a, e] = await Promise.all([read(actual, properties), read(expected, properties)])
      return a.some((v, i) => v !== e[i])
    })
    .toBe(true)
}

/** The surface a component reads (`--ds-surface`): `inverted`, `colored` or `default`; '' outside any surface. */
export function surfaceFlag(el: Locator): Promise<string> {
  return el.evaluate(n => getComputedStyle(n).getPropertyValue('--ds-surface').trim())
}
