export type DsBreakpoints = {
  /** Viewport ≥ md (768px) */
  md: boolean
  /** Viewport ≥ lg (1024px) */
  lg: boolean
  /** Viewport ≥ xl (1600px) */
  xl: boolean
}

export interface DsBreakpointObserver {
  listenToBreakpoint(breakpoints: DsBreakpoints): void
}
