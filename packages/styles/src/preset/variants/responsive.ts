import type { VariantObject } from 'unocss'
import {
  DsAliasBreakpointMd,
  DsAliasBreakpointLg,
  DsAliasBreakpointXl,
  DsAliasBreakpointTablet,
  DsAliasBreakpointDesktop,
  DsAliasBreakpointDesktopLg,
  DsAliasBreakpointDesktopXl,
  DsAliasBreakpointDesktop2Xl,
} from '@helvetia-design/tokens'
import { ROOT_FONT_SIZE_PX } from '@helvetia-design/tokens/constants'

interface BreakpointDef {
  min?: string
  max?: string
}

// Token px -> em, so queries follow the user's default font size (same as the SCSS bp() function).
const em = (px: number) => `${px / ROOT_FONT_SIZE_PX}em`

// md/lg/xl are the size-named prefixes. The rest is deprecated, removed in next major.
export const breakpoints: Record<string, BreakpointDef> = {
  'md': { min: em(DsAliasBreakpointMd) },
  'lg': { min: em(DsAliasBreakpointLg) },
  'xl': { min: em(DsAliasBreakpointXl) },
  'mobile': { max: em(DsAliasBreakpointTablet) },
  'tablet': { min: em(DsAliasBreakpointTablet) },
  'tablet-only': { min: em(DsAliasBreakpointTablet), max: em(DsAliasBreakpointDesktop) },
  'touch': { max: em(DsAliasBreakpointDesktop) },
  'desktop': { min: em(DsAliasBreakpointDesktop) },
  'desktop-only': { min: em(DsAliasBreakpointDesktop), max: em(DsAliasBreakpointDesktopLg) },
  'desktop-lg': { min: em(DsAliasBreakpointDesktopLg) },
  'desktop-xl': { min: em(DsAliasBreakpointDesktopXl) },
  'desktop-2xl': { min: em(DsAliasBreakpointDesktop2Xl) },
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
