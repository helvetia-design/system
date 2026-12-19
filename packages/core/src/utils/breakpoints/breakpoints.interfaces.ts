export type DsBreakpoints = {
  /** From 0 px, always true */
  sm: boolean
  /** From 768 px */
  md: boolean
  /** From 1024 px */
  lg: boolean
  /** From 1600 px */
  xl: boolean
  /** @deprecated Use `!md` (below 768 px) instead. */
  mobile: boolean
  /** @deprecated Use `md && !lg` instead. */
  tablet: boolean
  /** @deprecated Use `!lg` (below 1024 px) instead. */
  touch: boolean
  /** @deprecated Use `lg` instead. */
  desktop: boolean
  /** @deprecated Use `lg` or `xl` instead. */
  desktopLg: boolean
  /** @deprecated Use `lg` or `xl` instead. */
  desktopXl: boolean
  /** @deprecated Use `xl` instead. */
  desktop2Xl: boolean
}

export interface DsBreakpointObserver {
  listenToBreakpoint(breakpoints: DsBreakpoints): void
}
