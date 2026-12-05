export type DsBreakpoints = {
  /** Viewport ≥ md (768px) */
  md: boolean
  /** Viewport ≥ lg (1024px) */
  lg: boolean
  /** Viewport ≥ xl (1440px) */
  xl: boolean
  /** @deprecated Use `!md`. Removed in next major. */
  mobile: boolean
  /** @deprecated Use `md`. Removed in next major. */
  tablet: boolean
  /** @deprecated Use `!lg`. Removed in next major. */
  touch: boolean
  /** @deprecated Use `lg`. Removed in next major. */
  desktop: boolean
  /** @deprecated Use `lg` (no exact 1280 equivalent). Removed in next major. */
  desktopLg: boolean
  /** @deprecated Use `xl`. Removed in next major. */
  desktopXl: boolean
  /** @deprecated Use `xl`. Removed in next major. */
  desktop2Xl: boolean
}

export interface DsBreakpointObserver {
  listenToBreakpoint(breakpoints: DsBreakpoints): void
}
