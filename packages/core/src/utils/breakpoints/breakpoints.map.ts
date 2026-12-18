import { DsAliasBreakpointMd, DsAliasBreakpointLg, DsAliasBreakpointXl } from '@helvetia-design/tokens'
import { ROOT_FONT_SIZE_PX } from '@helvetia-design/tokens/constants'

// matchMedia in em agrees with the CSS breakpoints when the user changes the default font size.
// shortcut: innerWidth fallback ignores font-size, only for jsdom/SSR.
// A real matchMedia always matches `width >= 0em`; Stencil's SSR mock window never matches anything.
const hasRealMatchMedia = (win: Window) =>
  typeof win.matchMedia === 'function' && win.matchMedia('(width >= 0em)').matches
const from = (px: number) => (win: Window) =>
  hasRealMatchMedia(win) ? win.matchMedia(`(width >= ${px / ROOT_FONT_SIZE_PX}em)`).matches : win.innerWidth >= px

export const BREAKPOINTS_MAP = {
  md: from(DsAliasBreakpointMd),
  lg: from(DsAliasBreakpointLg),
  xl: from(DsAliasBreakpointXl),
}
