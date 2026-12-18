import { computed, Inject, Injectable, OnDestroy, signal } from '@angular/core'
import type { DsBreakpointObserver, DsBreakpoints, DsBreakpointSubject, DsBreakpointsUtil } from '@helvetia-design/core'
import { DsTokenBreakpointSubject, DsTokenBreakpoints } from '../utils/token'

@Injectable({ providedIn: 'root' })
export class DsBreakpointsService implements DsBreakpointObserver, OnDestroy {
  private readonly _state = signal<DsBreakpoints>({
    md: false,
    lg: false,
    xl: false,
  })

  readonly state = computed(() => this._state())
  readonly md = computed(() => this._state().md)
  readonly lg = computed(() => this._state().lg)
  readonly xl = computed(() => this._state().xl)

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
