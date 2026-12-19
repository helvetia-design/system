import { computed, Inject, Injectable, OnDestroy, signal } from '@angular/core'
import type { DsBreakpointObserver, DsBreakpoints, DsBreakpointSubject, DsBreakpointsUtil } from '@helvetia-design/core'
import { DsTokenBreakpointSubject, DsTokenBreakpoints } from '../utils/token'

@Injectable({ providedIn: 'root' })
export class DsBreakpointsService implements DsBreakpointObserver, OnDestroy {
  private readonly _state = signal<DsBreakpoints>({
    sm: false,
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
  readonly sm = computed(() => this._state().sm)
  readonly md = computed(() => this._state().md)
  readonly lg = computed(() => this._state().lg)
  readonly xl = computed(() => this._state().xl)
  /** @deprecated Use `!md` (below 768 px) instead. */
  readonly mobile = computed(() => this._state().mobile)
  /** @deprecated Use `md && !lg` instead. */
  readonly tablet = computed(() => this._state().tablet)
  /** @deprecated Use `!lg` (below 1024 px) instead. */
  readonly touch = computed(() => this._state().touch)
  /** @deprecated Use `lg` instead. */
  readonly desktop = computed(() => this._state().desktop)
  /** @deprecated Use `lg` or `xl` instead. */
  readonly desktopLg = computed(() => this._state().desktopLg)
  /** @deprecated Use `lg` or `xl` instead. */
  readonly desktopXl = computed(() => this._state().desktopXl)
  /** @deprecated Use `xl` instead. */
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
