import { test } from '@helvetia-design/playwright'
import type { Locator } from '@playwright/test'

// Shared by the accordion and accordion-list a11y suites.

/** WCAG relative-luminance contrast ratio of a text/UI color against the flattened backdrop behind `el`. */
export const contrast = async (locator: Locator, kind: 'text' | 'fill' | 'border' | 'focus') => {
  const result = await measureContrast(locator, kind)
  test.info().annotations.push({ type: `contrast:${kind}`, description: JSON.stringify(result) })
  return result
}

const measureContrast = async (locator: Locator, kind: 'text' | 'fill' | 'border' | 'focus') =>
  locator.evaluate((el: Element, kind: string) => {
    const parse = (value: string): [number, number, number, number] => {
      const m = value.match(/rgba?\(([^)]+)\)/)
      if (!m) throw new Error(`Cannot parse color: ${value}`)
      const p = m[1]
        .split(/[\s,/]+/)
        .filter(Boolean)
        .map(Number)
      return [p[0], p[1], p[2], p[3] ?? 1]
    }
    const lum = ([r, g, b]: number[]) => {
      const c = [r, g, b].map(v => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    }
    const parentOf = (node: Element): Element | null =>
      (node.assignedSlot as Element | null) ??
      node.parentElement ??
      ((node.getRootNode() as ShadowRoot).host as Element | undefined) ??
      null

    // Flatten backgrounds along the composed tree, nearest layer on top, white canvas below.
    const layers: number[][] = []
    for (let n: Element | null = el; n; n = parentOf(n)) {
      const bg = parse(getComputedStyle(n).backgroundColor)
      if (bg[3] > 0) layers.push(bg)
      if (bg[3] === 1) break
    }
    let backdrop = [255, 255, 255]
    for (const [r, g, b, a] of layers.reverse()) {
      backdrop = [r * a + backdrop[0] * (1 - a), g * a + backdrop[1] * (1 - a), b * a + backdrop[2] * (1 - a)]
    }

    let fg: string
    if (kind === 'text') fg = getComputedStyle(el).color
    else if (kind === 'fill') fg = getComputedStyle(el).fill
    else if (kind === 'border') fg = getComputedStyle(el, '::after').backgroundColor
    else {
      // Focus ring = outermost box-shadow layer on ::before (`vars.focus-styles`).
      const shadow = getComputedStyle(el, '::before').boxShadow
      const colors = shadow.match(/rgba?\([^)]+\)/g) ?? []
      if (colors.length === 0) throw new Error(`No focus ring: ${shadow}`)
      fg = colors[colors.length - 1]
    }
    const [r, g, b, a] = parse(fg)
    const flat = [r * a + backdrop[0] * (1 - a), g * a + backdrop[1] * (1 - a), b * a + backdrop[2] * (1 - a)]
    const [l1, l2] = [lum(flat), lum(backdrop)].sort((x, y) => y - x)
    return { ratio: Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100, fg, backdrop: `rgb(${backdrop.join(',')})` }
  }, kind)

/** Inner `#summary` button of a ds-accordion host (shadow root), for computed-style reads. */
export const shadowSummary = (accordion: Locator) => accordion.locator('#summary')
