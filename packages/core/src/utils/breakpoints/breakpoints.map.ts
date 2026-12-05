import {
  DsAliasBreakpointMd,
  DsAliasBreakpointLg,
  DsAliasBreakpointXl,
  DsAliasBreakpointDesktopLg,
  DsAliasBreakpointDesktop2Xl,
} from '@helvetia-design/tokens'

// matchMedia in em agrees with the CSS breakpoints when the user changes the default font size (1em = 16px).
// shortcut: innerWidth fallback ignores font-size, only for jsdom/SSR.
// A real matchMedia always matches `width >= 0em`; Stencil's SSR mock window never matches anything.
const hasRealMatchMedia = (win: Window) =>
  typeof win.matchMedia === 'function' && win.matchMedia('(width >= 0em)').matches
const from = (px: number) => (win: Window) =>
  hasRealMatchMedia(win) ? win.matchMedia(`(width >= ${px / 16}em)`).matches : win.innerWidth >= px

const isMd = from(DsAliasBreakpointMd)
const isLg = from(DsAliasBreakpointLg)
const isXl = from(DsAliasBreakpointXl)
const fromDesktopLg = from(DsAliasBreakpointDesktopLg)
const fromDesktop2Xl = from(DsAliasBreakpointDesktop2Xl)

export const BREAKPOINTS_MAP = {
  md: isMd,
  lg: isLg,
  xl: isXl,
  mobile: (win: Window) => !isMd(win),
  tablet: (win: Window) => isMd(win) && !isLg(win),
  touch: (win: Window) => !isLg(win),
  desktop: isLg,
  desktopLg: (win: Window) => fromDesktopLg(win) && !isXl(win),
  desktopXl: (win: Window) => isXl(win) && !fromDesktop2Xl(win),
  desktop2Xl: fromDesktop2Xl,
}
