import { FLUID_EXTENSION_KEY, RESPONSIVE_DIMENSION_EXTENSION_KEY, toPx, type FluidExtension } from './css-value.js'

// Rules: packages/tokens/CONTEXT.md "Fluid tokens". Keeps `com.helvetia.fluid` and the legacy
// `com.helvetia.responsive` map one source until the next major removes the latter. Runs on the raw tree.
type TokenNode = Record<string, unknown>

const MAX_RATIO = 2.5 // WCAG 1.4.4: 200 % zoom must still enlarge text past the vw part; text tokens only

/** Follows `{reference}`s to a literal {value, unit} and returns it in px (rem via `ROOT_FONT_SIZE_PX`), or null. */
export const resolvePx = (root: TokenNode, value: unknown): number | null => {
  let current = value
  for (let hops = 0; typeof current === 'string' && hops < 20; hops++) {
    const match = /^\{(.+)\}$/.exec(current)
    if (!match) return null
    let node: unknown = root
    for (const segment of match[1].split('.')) node = (node as TokenNode | undefined)?.[segment]
    current = (node as TokenNode | undefined)?.['$value']
  }
  const { value: num, unit } = (current ?? {}) as { value?: unknown; unit?: unknown }
  if (typeof num !== 'number') return null
  return toPx(num, unit)
}

/** One message per broken rule per fluid token; empty when everything holds. */
export const validateFluid = (tokens: TokenNode): string[] => {
  const errors: string[] = []

  const walk = (node: unknown, path: string[]) => {
    if (typeof node !== 'object' || node === null) return
    const record = node as TokenNode
    const extensions = record['$extensions'] as TokenNode | undefined
    const fluid = extensions?.[FLUID_EXTENSION_KEY] as Partial<FluidExtension> | undefined
    if (fluid) {
      const name = path.join('.')
      const responsive = extensions?.[RESPONSIVE_DIMENSION_EXTENSION_KEY] as TokenNode | undefined
      const min = resolvePx(tokens, fluid.min)
      const max = resolvePx(tokens, fluid.max)
      const step = fluid.step?.unit === 'px' && typeof fluid.step.value === 'number' ? fluid.step.value : null
      if (min === null || max === null || step === null || step <= 0) {
        errors.push(`${name}: fluid min/max must resolve to px or rem and step must be {value, unit: "px"}`)
        return
      }
      // Until the next major the responsive map feeds the -mobile/-tablet/-desktop clones; required.
      if (!responsive) errors.push(`${name}: fluid token needs com.helvetia.responsive until the next major`)
      const isText = path.some(segment => segment.endsWith('Text'))
      if (isText && max > MAX_RATIO * min) errors.push(`${name}: max ${max}px > 2.5 × min ${min}px (WCAG 1.4.4)`)
      if (responsive && resolvePx(tokens, responsive.mobile) !== min)
        errors.push(`${name}: fluid min ≠ responsive mobile`)
      if (responsive && resolvePx(tokens, responsive.desktop) !== max)
        errors.push(`${name}: fluid max ≠ responsive desktop`)
      if (min % step !== 0 || max % step !== 0) errors.push(`${name}: min/max not a multiple of step ${step}px`)
      return
    }
    for (const [key, child] of Object.entries(record)) if (!key.startsWith('$')) walk(child, [...path, key])
  }

  walk(tokens, [])
  return errors
}
