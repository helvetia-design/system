import {
  DsAliasBreakpointMd,
  DsAliasBreakpointLg,
  DsAliasBreakpointXl,
  DsAliasBreakpointDesktopLg,
  DsAliasBreakpointDesktopXl,
  DsAliasBreakpointDesktop2Xl,
} from '@helvetia-design/tokens'
import { ROOT_FONT_SIZE_PX } from '@helvetia-design/tokens/constants'

// matchMedia in em agrees with the CSS breakpoints when the user changes the default font size.
// shortcut: innerWidth fallback ignores font-size, only for jsdom/SSR.
// A real matchMedia always matches `width >= 0em`; Stencil's SSR mock window never matches anything.
const hasRealMatchMedia = (win: Window) =>
  typeof win.matchMedia === 'function' && win.matchMedia('(width >= 0em)').matches
const from = (px: number) => (win: Window) =>
  hasRealMatchMedia(win) ? win.matchMedia(`(width >= ${px / ROOT_FONT_SIZE_PX}em)`).matches : win.innerWidth >= px

const isMd = from(DsAliasBreakpointMd)
const isLg = from(DsAliasBreakpointLg)
const isXl = from(DsAliasBreakpointXl)
const fromDesktopLg = from(DsAliasBreakpointDesktopLg)
// Deprecated desktopXl keeps the old 1440 edge; xl itself sits at 1600.
const fromDesktopXl = from(DsAliasBreakpointDesktopXl)
const fromDesktop2Xl = from(DsAliasBreakpointDesktop2Xl)

export const BREAKPOINTS_MAP = {
  md: isMd,
  lg: isLg,
  xl: isXl,
  mobile: (win: Window) => !isMd(win),
  tablet: (win: Window) => isMd(win) && !isLg(win),
  touch: (win: Window) => !isLg(win),
  desktop: isLg,
  desktopLg: (win: Window) => fromDesktopLg(win) && !fromDesktopXl(win),
  desktopXl: (win: Window) => fromDesktopXl(win) && !fromDesktop2Xl(win),
  desktop2Xl: fromDesktop2Xl,
}
