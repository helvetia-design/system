import type { DsBreakpoints } from './breakpoints.interfaces'
import { dsBrowser } from '../browser'
import { BREAKPOINTS_MAP } from './breakpoints.map'

export type DsBreakpoint = keyof typeof BREAKPOINTS_MAP

export class DsBreakpointsUtil {
  private win?: any
  private breakpoints: DsBreakpoint[] = []

  constructor() {
    if (dsBrowser.hasWindow) {
      this.win = window
      this.win.DesignSystem = this.win.DesignSystem || {}
      this.detect()
    }
  }

  /**
   * Is true when viewport is at least md (768px)
   */
  public get isMd(): boolean {
    return this.includes('md')
  }

  /**
   * Is true when viewport is at least lg (1024px)
   */
  public get isLg(): boolean {
    return this.includes('lg')
  }

  /**
   * Is true when viewport is at least xl (1600px)
   */
  public get isXl(): boolean {
    return this.includes('xl')
  }

  /**
   * Verifies if given breakpoint is active
   * @param breakpoint
   * @returns boolean: True if breakpoint is active
   */
  public includes(breakpoint: DsBreakpoint): boolean {
    this.detect()
    return !!this.breakpoints?.includes(breakpoint)
  }

  /**
   * Detects breakpoints and updates state
   * @returns breakpoints: list of breakpoints which are active
   */
  public detect(): DsBreakpoint[] {
    if (this.win) {
      this.breakpoints = (Object.keys(BREAKPOINTS_MAP) as DsBreakpoint[]).filter(p => BREAKPOINTS_MAP[p](this.win))
      this.win.DesignSystem.breakpoints = this.breakpoints
      this.win.DesignSystem.platforms = this.breakpoints
    }
    return this.breakpoints
  }

  /**
   * Turns the breakpoints array to a object.
   * @returns Object with all the breakpoints
   */
  public toObject(): DsBreakpoints {
    return {
      md: this.breakpoints.includes('md'),
      lg: this.breakpoints.includes('lg'),
      xl: this.breakpoints.includes('xl'),
    }
  }
}

export const dsBreakpoints = /*@__PURE__*/ new DsBreakpointsUtil()
