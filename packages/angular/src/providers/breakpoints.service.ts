import { computed, Inject, Injectable, OnDestroy, signal } from '@angular/core'
import type { DsBreakpointObserver, DsBreakpoints, DsBreakpointSubject, DsBreakpointsUtil } from '@helvetia-design/core'
import { DsTokenBreakpointSubject, DsTokenBreakpoints } from '../utils/token'

@Injectable({ providedIn: 'root' })
export class DsBreakpointsService implements DsBreakpointObserver, OnDestroy {
  private readonly _state = signal<DsBreakpoints>({
    md: false,
    lg: false,
    xl: false,
    mobile: false,
    tablet: false,
    touch: false,
    desktop: false,
    desktopLg: false,
    desktopXl: false,
    desktop2Xl: false,
  })

  readonly state = computed(() => this._state())
  readonly md = computed(() => this._state().md)
  readonly lg = computed(() => this._state().lg)
  readonly xl = computed(() => this._state().xl)
  /** @deprecated Use `!md()`. Removed in next major. */
  readonly mobile = computed(() => this._state().mobile)
  /** @deprecated Use `md()`. Removed in next major. */
  readonly tablet = computed(() => this._state().tablet)
  /** @deprecated Use `!lg()`. Removed in next major. */
  readonly touch = computed(() => this._state().touch)
  /** @deprecated Use `lg()`. Removed in next major. */
  readonly desktop = computed(() => this._state().desktop)
  /** @deprecated Use `lg()` (no exact 1280 equivalent). Removed in next major. */
  readonly desktopLg = computed(() => this._state().desktopLg)
  /** @deprecated Use `xl()`. Removed in next major. */
  readonly desktopXl = computed(() => this._state().desktopXl)
  /** @deprecated Use `xl()`. Removed in next major. */
  readonly desktop2Xl = computed(() => this._state().desktop2Xl)

  constructor(
    @Inject(DsTokenBreakpoints) private breakpoints: DsBreakpointsUtil,
    @Inject(DsTokenBreakpointSubject) private breakpointSubject: DsBreakpointSubject,
  ) {
    this._state.set(this.breakpoints.toObject())
    this.breakpointSubject.attach(this)
  }

  listenToBreakpoint(breakpoints: DsBreakpoints): void {
    this._state.set(breakpoints)
  }

  ngOnDestroy(): void {
    this.breakpointSubject.detach(this)
  }
}
