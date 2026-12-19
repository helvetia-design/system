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

const breakpointMd = DsAliasBreakpointMd
const breakpointLg = DsAliasBreakpointLg
const breakpointXl = DsAliasBreakpointXl
const breakpointTablet = DsAliasBreakpointTablet
const breakpointDesktop = DsAliasBreakpointDesktop
const breakpointDesktopLg = DsAliasBreakpointDesktopLg
const breakpointDesktopXl = DsAliasBreakpointDesktopXl
const breakpointDesktop2Xl = DsAliasBreakpointDesktop2Xl

const isMobile = (win: Window) => {
  const width = win.innerWidth
  return width < breakpointTablet
}

const isTablet = (win: Window) => {
  const width = win.innerWidth
  return width >= breakpointTablet && width < breakpointDesktop
}

const isTouch = (win: Window) => isMobile(win) || isTablet(win)

const isDesktop = (win: Window) => !isTouch(win)

const isDesktopLg = (win: Window) => {
  const width = win.innerWidth
  return width >= breakpointDesktopLg && width < breakpointDesktopXl
}

const isDesktopXl = (win: Window) => {
  const width = win.innerWidth
  return width >= breakpointDesktopXl && width < breakpointDesktop2Xl
}

const isDesktop2Xl = (win: Window) => {
  const width = win.innerWidth
  return width >= breakpointDesktop2Xl
}

// t-shirt keys are min-width ("from"), like the @md: utilities and the md mixin
const isSm = () => true
const isMd = (win: Window) => win.innerWidth >= breakpointMd
const isLg = (win: Window) => win.innerWidth >= breakpointLg
const isXl = (win: Window) => win.innerWidth >= breakpointXl

export const BREAKPOINTS_MAP = {
  sm: isSm,
  md: isMd,
  lg: isLg,
  xl: isXl,
  mobile: isMobile,
  tablet: isTablet,
  touch: isTouch,
  desktop: isDesktop,
  desktopLg: isDesktopLg,
  desktopXl: isDesktopXl,
  desktop2Xl: isDesktop2Xl,
}
