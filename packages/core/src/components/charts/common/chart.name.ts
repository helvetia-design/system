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

/** `getChartName` for a chart element, with `aria-labelledby` ids looked up in the element's root. */
export const resolveChartName = (
  el: HTMLElement,
  inherited: Record<string, string>,
  heading: string,
  fallbackName: string,
): ChartName => getChartName(inherited, heading, el.getRootNode() as Document | ShadowRoot, fallbackName)

/** The name of an axis for the summary: the translated word, with the axis label in brackets when one is set. */
export const getAxisName = (word: string, label: string | undefined): string => {
  const text = label?.trim()
  return text ? `${word} (${text})` : word
}

/** Returns a check that warns once per chart in the console when the chart has no accessible name. */
export const createNameWarning = (tag: string) => {
  let warned = false
  return (name: ChartName): void => {
    if (!name.fallback || warned) return
    warned = true
    console.warn(`[${tag}] The chart has no accessible name. Set \`aria-label\` or \`aria-labelledby\`.`)
  }
}
