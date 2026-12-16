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
  probe.style.cssText = 'position:absolute;visibility:hidden;'
  // setProperty takes one declaration value, so a consumer color cannot add declarations.
  probe.style.setProperty('color', color)
  // The host has no slot, so a light DOM probe is outside the flat tree and gets no computed color.
  const parent = el.shadowRoot ?? el
  parent.appendChild(probe)
  const resolved = getComputedStyle(probe).color
  probe.remove()
  return resolved || color
}

// ds-token-check: intentional — sentinel width that no token resolves to
const UNSET = 99999

/** Like `resolvePx`, but a property that resolves to `0` yields 0. Only a missing property yields `fallback`. */
export const resolveLength = (el: Element | undefined, prop: string, fallback: number): number => {
  if (!el || !Build.isBrowser) return fallback
  const probe = document.createElement('div')
  probe.style.cssText = `position:absolute;visibility:hidden;width:var(${prop}, ${UNSET}px);`
  const parent = el.shadowRoot ?? el
  parent.appendChild(probe)
  const width = probe.getBoundingClientRect().width
  probe.remove()
  return width === UNSET ? fallback : width
}

export interface ChartColorResolver {
  resolve: (color: string) => string
  clear: () => void
}

/** A `resolveColor` with a cache per color expression. Clear it when the theme or the tokens may have changed. */
export const createColorResolver = (getEl: () => Element | undefined): ChartColorResolver => {
  const cache = new Map<string, string>()
  return {
    resolve: color => {
      let resolved = cache.get(color)
      if (resolved === undefined) {
        resolved = resolveColor(getEl(), color)
        cache.set(color, resolved)
      }
      return resolved
    },
    clear: () => cache.clear(),
  }
}
