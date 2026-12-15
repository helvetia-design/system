export interface ChartName {
  name: string
  /** True when nothing names the chart and the translated fallback is used. */
  fallback: boolean
  /** True when the name is the visible heading, so the figure can point at it with `aria-labelledby`. */
  fromHeading: boolean
}

/** Resolves the accessible name of a chart: `aria-label`, then `aria-labelledby`, then the heading, then the fallback. */
export const getChartName = (
  inherited: Record<string, string>,
  heading: string,
  root: Document | ShadowRoot,
  fallbackName: string,
): ChartName => {
  const label = inherited['aria-label']?.trim()
  if (label) return { name: label, fallback: false, fromHeading: false }
  const ids = inherited['aria-labelledby']?.split(/\s+/).filter(Boolean) ?? []
  const text = ids
    .map(id => root.getElementById?.(id)?.textContent?.trim() ?? '')
    .filter(Boolean)
    .join(' ')
  if (text) return { name: text, fallback: false, fromHeading: false }
  if (heading.trim()) return { name: heading.trim(), fallback: false, fromHeading: true }
  return { name: fallbackName, fallback: true, fromHeading: false }
}
