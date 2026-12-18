import { arrow, autoUpdate, flip, hide, limitShift, offset, shift } from '@floating-ui/dom'
import { cornerRadius, tetherOffset } from '../popup-tether'
import { Component, Element, Event, EventEmitter, h, Host, Listen, Method, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import { Logger, type LogInstance, dsBrowser, isEscapeKey, OneOf, positionFloating, Type } from '@utils'
import {
  TOOLTIP_PLACEMENTS,
  type TooltipPlacement,
  type TooltipDidAnimateDetail,
  type TooltipWillAnimateDetail,
} from './tooltip.interfaces'

let tooltipIds = 0

/** SSR/no-DOM fallback, kept in sync with `--ds-tooltip-offset` and `--ds-tooltip-gutter` (`Alias.Space.Gap.XS`). */
const DEFAULT_OFFSET = 8

/** Grace period that lets the pointer travel from the trigger onto the tooltip (WCAG 1.4.13 hoverable). */
const HOVER_DISMISS_DELAY = 100

/** Pause before a hover presents the tooltip, so a pointer merely passing over the trigger does not flash it. Focus and `open` stay instant. */
const HOVER_PRESENT_DELAY = 500

/**
 * Tooltip displays contextual information when users hover over, focus on, or tap a trigger element.
 *
 * @slot - The tooltip content text.
 * @part container - The floating tooltip container element.
 * @part content - The inner content wrapper element.
 * @part arrow - The arrow indicator, rendered when `arrow` is set.
 */
@Component({
  tag: 'ds-tooltip',
  styleUrl: 'tooltip.host.scss',
  shadow: true,
})
export class Tooltip implements DsComponentInterface {
  private tooltipId = `ds-tooltip-${tooltipIds++}`
  private containerEl: HTMLDivElement | undefined
  private arrowEl: HTMLDivElement | undefined
  private cleanup?: () => void
  private trigger: HTMLElement | undefined
  private positionTarget: HTMLElement | undefined
  private spacing: { offset: number; gutter: number } | undefined
  private dismissTimer: ReturnType<typeof setTimeout> | undefined
  private presentTimer: ReturnType<typeof setTimeout> | undefined
  private handleHoverEnter = () => this.scheduleHoverPresent()
  // Pointer-initiated or programmatic focus (e.g. a dialog's initial focus) must not pop the tooltip; keyboard focus does.
  private handleFocus = () => {
    if (this.isTriggerFocusVisible()) this.present()
  }
  private handleDismiss = () => this.dismiss()
  private handleDelayedDismiss = () => this.scheduleDismiss()
  private handleContainerMouseEnter = () => this.clearDismissTimer()

  log!: LogInstance

  @Logger('tooltip')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  /**
   * Internal presented state
   */
  @State() presented = false

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Id of the reference element. Defaults to the trigger element.
   */
  @Prop()
  @Type('string')
  readonly reference: string = ''

  /**
   * Preferred placement of the tooltip relative to the trigger.
   */
  @Prop()
  @OneOf(TOOLTIP_PLACEMENTS)
  readonly placement: TooltipPlacement = 'bottom'

  /**
   * Offset in pixels from the trigger element to the tooltip.
   * Defaults to the `--ds-tooltip-offset` token when not set.
   */
  @Prop()
  @Type('number')
  readonly offset: number | undefined = undefined

  /**
   * Defines the maximum width of the tooltip content in pixels.
   * Defaults to the `--ds-tooltip-max-width` token; always capped to the viewport.
   */
  @Prop()
  @Type('number')
  readonly contentWidth: number | undefined = undefined

  /**
   * When true, the tooltip is shown immediately on load without user interaction.
   */
  @Prop()
  @Type('boolean')
  readonly open: boolean = false

  /**
   * When true, the tooltip never presents, even on hover/focus of the trigger.
   */
  @Prop()
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * If `true`, renders a small arrow pointing from the tooltip toward its trigger.
   */
  @Prop()
  @Type('boolean')
  readonly arrow: boolean = false

  /**
   * @internal
   * When `false`, the trigger gets no `aria-describedby` to this tooltip. `ds-hint` uses it in reference mode, where the
   * description is written on the trigger itself (a cross-shadow ID reference would be invalid).
   */
  @Prop()
  @Type('boolean')
  readonly describeTrigger: boolean = true

  @Watch('offset')
  offsetChanged() {
    this.resolveSpacing()
  }

  @Watch('contentWidth')
  contentWidthChanged(newValue: number | undefined) {
    if (newValue == null) {
      this.el.style.removeProperty('--tooltip-max-width')
    } else {
      this.el.style.setProperty('--tooltip-max-width', `${newValue}px`)
    }
  }

  /**
   * Emitted before the animation starts.
   */
  @Event() dsWillAnimate!: EventEmitter<TooltipWillAnimateDetail>

  /**
   * Emitted after the animation has finished.
   */
  @Event() dsDidAnimate!: EventEmitter<TooltipDidAnimateDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback(): void {
    // Reconnecting after a DOM move: componentDidLoad only runs once, but disconnectedCallback detached the trigger.
    if (this.containerEl && !this.trigger) this.attachTrigger()
  }

  componentDidLoad(): void {
    this.contentWidthChanged(this.contentWidth)
    this.attachTrigger()
  }

  disconnectedCallback(): void {
    this.clearDismissTimer()
    this.clearPresentTimer()

    if (this.cleanup) {
      this.cleanup()
      this.cleanup = undefined
    }

    if (this.trigger) {
      if (this.describeTrigger) this.removeDescribedBy(this.trigger)
      this.trigger.removeEventListener('mouseenter', this.handleHoverEnter)
      this.trigger.removeEventListener('focus', this.handleFocus)
      this.trigger.removeEventListener('mouseleave', this.handleDelayedDismiss)
      this.trigger.removeEventListener('blur', this.handleDismiss)
      this.trigger = undefined
    }
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('keydown', { target: 'document' })
  listenToKeyDown(ev: KeyboardEvent): void {
    if (!this.presented) return

    if (isEscapeKey(ev)) {
      // preventDefault also stops a surrounding native <dialog> (ds-modal, ds-drawer) from closing on the same Escape.
      ev.preventDefault()
      ev.stopPropagation()
      this.dismiss()
    }
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * Shows the tooltip and positions it relative to the trigger element.
   */
  @Method()
  async present(): Promise<boolean> {
    const trigger = this.triggerElement
    if (!trigger || !this.containerEl || this.disabled) return false

    this.clearDismissTimer()
    this.clearPresentTimer()

    this.dsWillAnimate.emit(true)

    this.presented = true
    this.positionTarget = trigger
    this.resolveSpacing()

    if (this.cleanup) {
      this.cleanup()
    }

    this.cleanup = autoUpdate(trigger, this.containerEl, () => this.update(), {
      ancestorScroll: true,
      ancestorResize: true,
      elementResize: false,
      layoutShift: true,
      animationFrame: false,
    })

    this.dsDidAnimate.emit(true)
    return true
  }

  /**
   * Hides the tooltip and cleans up the position updater.
   */
  @Method()
  async dismiss(): Promise<boolean> {
    if (!this.containerEl) return false

    this.clearDismissTimer()
    this.clearPresentTimer()

    this.dsWillAnimate.emit(false)

    if (this.cleanup) {
      this.cleanup()
      this.cleanup = undefined
    }

    this.positionTarget = undefined
    this.presented = false

    this.dsDidAnimate.emit(false)
    return true
  }

  /**
   * Recomputes the tooltip position using floating-ui.
   */
  @Method()
  async update(): Promise<boolean> {
    const trigger = this.positionTarget ?? this.triggerElement
    if (!trigger || !this.containerEl) return false

    const { offset: distance, gutter } = this.spacing ?? this.resolveSpacing()

    const { middlewareData } = await positionFloating(trigger, this.containerEl, {
      placement: this.placement,
      middleware: [
        offset(distance),
        flip(),
        dsBrowser.hasWindow && !window.frameElement
          ? shift({ padding: gutter, limiter: limitShift({ offset: tetherOffset(this.containerEl, this.arrowEl) }) })
          : undefined,
        this.arrow && this.arrowEl
          ? arrow({ element: this.arrowEl, padding: cornerRadius(this.containerEl) })
          : undefined,
        hide(),
      ],
    })

    // trigger scrolled out of view or clipped: hide the tooltip instead of leaving it floating alone
    this.containerEl.style.visibility = middlewareData.hide?.referenceHidden ? 'hidden' : ''

    if (this.arrow && this.arrowEl && middlewareData.arrow) {
      const { x: ax, y: ay } = middlewareData.arrow
      Object.assign(this.arrowEl.style, {
        left: ax != null ? `${ax}px` : '',
        top: ay != null ? `${ay}px` : '',
      })
    }

    return true
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private get triggerElement(): HTMLElement | null {
    if (!dsBrowser.hasDocument) return null
    const selector = `[id="${this.reference}"]`
    // Scoped to the tooltip's own (shadow) root so components can reference triggers inside their shadow DOM
    const root = this.el.getRootNode() as Document | ShadowRoot
    return (root.querySelector?.(selector) as HTMLElement | null) ?? document.querySelector(selector)
  }

  private attachTrigger(): void {
    const trigger = this.triggerElement
    if (!trigger) return

    this.trigger = trigger
    if (this.describeTrigger) this.addDescribedBy(trigger)

    trigger.addEventListener('mouseenter', this.handleHoverEnter)
    trigger.addEventListener('focus', this.handleFocus)
    trigger.addEventListener('mouseleave', this.handleDelayedDismiss)
    trigger.addEventListener('blur', this.handleDismiss)

    if (this.open) {
      this.present()
    }
  }

  private addDescribedBy(trigger: HTMLElement): void {
    const ids = this.describedByIds(trigger)
    if (!ids.includes(this.tooltipId)) {
      trigger.setAttribute('aria-describedby', [...ids, this.tooltipId].join(' '))
    }
  }

  private removeDescribedBy(trigger: HTMLElement): void {
    const ids = this.describedByIds(trigger).filter(id => id !== this.tooltipId)
    if (ids.length > 0) {
      trigger.setAttribute('aria-describedby', ids.join(' '))
    } else {
      trigger.removeAttribute('aria-describedby')
    }
  }

  private describedByIds(trigger: HTMLElement): string[] {
    return (trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)
  }

  private scheduleHoverPresent(): void {
    // Touch has no hover: the emulated mouseenter of a tap must not present (keyboard focus and `open` still do)
    if (window.matchMedia?.('(hover: none)').matches) return
    this.clearDismissTimer()
    // Re-entering while already presented (during the dismiss grace period) keeps it open without a new delay.
    if (this.presented) return

    this.clearPresentTimer()
    this.presentTimer = setTimeout(() => this.present(), HOVER_PRESENT_DELAY)
  }

  private clearPresentTimer(): void {
    clearTimeout(this.presentTimer)
    this.presentTimer = undefined
  }

  private scheduleDismiss(): void {
    this.clearDismissTimer()
    this.clearPresentTimer()
    if (!this.presented) return

    this.dismissTimer = setTimeout(() => {
      // only keyboard focus holds it open; programmatic focus (a popup's initial focus) must not pin it
      if (!this.isTriggerFocusVisible()) this.dismiss()
    }, HOVER_DISMISS_DELAY)
  }

  private isTriggerFocusVisible(): boolean {
    const root = this.trigger?.getRootNode() as Document | ShadowRoot | undefined
    if (!this.trigger || root?.activeElement !== this.trigger) return false
    // a shadow host (e.g. ds-button) never matches :focus-visible itself, its focused inner control does
    const focused = this.trigger.shadowRoot?.activeElement ?? this.trigger
    return focused.matches(':focus-visible')
  }

  private clearDismissTimer(): void {
    if (this.dismissTimer !== undefined) {
      clearTimeout(this.dismissTimer)
      this.dismissTimer = undefined
    }
  }

  /**
   * Resolves the trigger-to-tooltip distance in pixels.
   *
   * The `offset` prop wins when set, otherwise the value comes from the
   * `--_tooltip-offset` variable (fed by the `--ds-tooltip-offset` token).
   * floating-ui needs a number, so the computed value has to be read and
   * converted here instead of being used as a `var()` in the stylesheet.
   */
  private resolveOffset(): number {
    return this.offset !== undefined ? this.offset : this.resolvePx('--_tooltip-offset')
  }

  private resolveSpacing(): { offset: number; gutter: number } {
    this.spacing = { offset: this.resolveOffset(), gutter: this.resolvePx('--_tooltip-gutter') }
    return this.spacing
  }

  /** Reads a length custom property (px or rem) as a number; falls back to `DEFAULT_OFFSET`. */
  private resolvePx(property: string): number {
    try {
      const value = getComputedStyle(this.el).getPropertyValue(property).trim()
      const amount = Number.parseFloat(value)

      if (!Number.isNaN(amount)) {
        if (value.endsWith('rem')) {
          const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
          return Number.isNaN(rootFontSize) ? DEFAULT_OFFSET : amount * rootFontSize
        }
        return amount
      }
    } catch {
      // Ignore errors, e.g. if getComputedStyle is not available
    }

    return DEFAULT_OFFSET
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    return (
      <Host id={this.tooltipId} role="tooltip" aria-hidden={`${!this.presented}`}>
        <div
          part="container"
          ref={el => (this.containerEl = el)}
          onMouseEnter={this.handleContainerMouseEnter}
          onMouseLeave={this.handleDelayedDismiss}
        >
          <div part="content" data-testid="ds-tooltip-content">
            <slot></slot>
          </div>
          {this.arrow && <div part="arrow" ref={el => (this.arrowEl = el)} />}
        </div>
      </Host>
    )
  }
}
