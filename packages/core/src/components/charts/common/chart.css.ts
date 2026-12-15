import { Build } from '@stencil/core'

/** Resolved px value of a custom property on `el`, or `fallback` on the server or when it does not resolve. */
export const resolvePx = (el: Element | undefined, prop: string, fallback: number): number => {
  if (!el || !Build.isBrowser) return fallback
  const probe = document.createElement('div')
  probe.style.cssText = `position:absolute;visibility:hidden;width:var(${prop});`
  // The host has no slot, so a light DOM probe is outside the flat tree and gets no layout.
  const parent = el.shadowRoot ?? el
  parent.appendChild(probe)
  const width = probe.getBoundingClientRect().width
  probe.remove()
  return width > 0 ? width : fallback
}

/** Resolves a CSS color, including `var()` references, to the computed color on `el`. Returns the input on the server. */
export const resolveColor = (el: Element | undefined, color: string): string => {
  if (!el || !Build.isBrowser || !color.startsWith('var(')) return color
  const probe = document.createElement('span')
  probe.style.cssText = `position:absolute;visibility:hidden;color:${color};`
  // The host has no slot, so a light DOM probe is outside the flat tree and gets no computed color.
  const parent = el.shadowRoot ?? el
  parent.appendChild(probe)
  const resolved = getComputedStyle(probe).color
  probe.remove()
  return resolved || color
}
