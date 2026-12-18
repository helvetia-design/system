import type { VariantObject } from 'unocss'
import { DsAliasBreakpointMd, DsAliasBreakpointLg, DsAliasBreakpointXl } from '@helvetia-design/tokens'
import { ROOT_FONT_SIZE_PX } from '@helvetia-design/tokens/constants'

interface BreakpointDef {
  min?: string
  max?: string
}

// Token px -> em, so queries follow the user's default font size (same as the SCSS bp() function).
const em = (px: number) => `${px / ROOT_FONT_SIZE_PX}em`

export const breakpoints: Record<string, BreakpointDef> = {
  'md': { min: em(DsAliasBreakpointMd) },
  'lg': { min: em(DsAliasBreakpointLg) },
  'xl': { min: em(DsAliasBreakpointXl) },
  'until-md': { max: em(DsAliasBreakpointMd) },
  'until-lg': { max: em(DsAliasBreakpointLg) },
  'until-xl': { max: em(DsAliasBreakpointXl) },
}

function mediaQuery({ min, max }: BreakpointDef): string {
  if (min && max) return `screen and (width >= ${min}) and (width < ${max})`
  if (min) return `screen and (width >= ${min})`
  return `screen and (width < ${max})`
}

export const responsiveVariants: VariantObject[] = Object.entries(breakpoints).map(([name, def]) => ({
  name: `breakpoint-${name}`,
  match(matcher: string) {
    const prefix = `${name}:`
    if (!matcher.startsWith(prefix)) return
    return {
      matcher: matcher.slice(prefix.length),
      handle: (input, next) =>
        next({
          ...input,
          parent: `${input.parent ? `${input.parent} ` : ''}@media ${mediaQuery(def)}`,
        }),
    }
  },
  autocomplete: `${name}:`,
}))

// Pseudo-class variants: hover:, focus:, active:
export const pseudoVariants: VariantObject[] = [
  { pseudo: ':hover:not(:active)', prefix: 'hover' },
  { pseudo: ':focus', prefix: 'focus' },
  { pseudo: ':active', prefix: 'active' },
].map(({ pseudo, prefix }) => ({
  name: `pseudo-${prefix}`,
  match(matcher: string) {
    const p = `${prefix}:`
    if (!matcher.startsWith(p)) return
    return {
      matcher: matcher.slice(p.length),
      selector: (s: string) => `${s}${pseudo}`,
    }
  },
  autocomplete: `${prefix}:`,
}))
