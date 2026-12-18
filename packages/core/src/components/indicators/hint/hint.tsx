import { Component, Element, h, Host, Listen, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import {
  DsBreakpointObserver,
  DsBreakpoints,
  ListenToBreakpoints,
  Logger,
  type LogInstance,
  isEscapeKey,
  OneOf,
  Type,
} from '@utils'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  ListenToConfig,
  defaultConfig,
  type DsLanguage,
  type DsRegion,
} from '@global'
import { POPUP_PLACEMENTS, type PopupPlacement } from '../../overlays/popup/popup.interfaces'
import { i18nDsHint } from './hint.i18n'
import { HINT_COLORS, type HintColor } from './hint.interfaces'
import type { TooltipPlacement } from '../../overlays/tooltip/tooltip.interfaces'
import { alertState, alertStateIcon } from '../../overlays/alert/alert-state'
import { i18nDsAlertState } from '../../overlays/alert/alert-state.i18n'

/** Content a tooltip-style panel cannot offer to the keyboard — reference mode is for text only. */
const INTERACTIVE_SELECTOR = 'a[href], button, input, select, textarea, [tabindex], ds-button, ds-link, ds-close'

/**
 * Hint displays contextual help via an info-circle trigger button.
 * On touch viewports (< 1024 px) it opens a ds-drawer (bottom sheet);
 * on desktop it opens a ds-popup (floating panel).
 *
 * @slot title - The hint panel heading.
 * @slot       - The hint body content.
 * @part trigger - The info-circle trigger button.
 */
@Component({
  tag: 'ds-hint',
  styleUrl: 'hint.host.scss',
  shadow: true,
})
export class Hint implements DsComponentInterface, DsConfigObserver, DsBreakpointObserver {
  private popupEl: HTMLDsPopupElement | undefined
  private drawerEl: HTMLDsDrawerElement | undefined
  private triggerButtonEl: HTMLButtonElement | undefined
  private tooltipEl: HTMLDsTooltipElement | undefined
  private referenceEl: HTMLElement | undefined
  private attachedReference = ''
  private lastPointerType = ''
  // one-shot: present the reference drawer on the render that mounts it, never again while it closes
  private presentReferenceDrawer = false

  log!: LogInstance

  @Logger('hint')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() isOpen = false
  @State() isBelowLg = false
  /** Reference mode: a touch tap swaps the tooltip for the drawer until it is closed again. */
  @State() referenceDrawer = false
  @State() animated = true
  @State() language: DsLanguage = defaultConfig.language
  @State() region: DsRegion = defaultConfig.region

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Id of an external element the hint describes (e.g. a `disabledInteractive` ds-button). The hint then opens on
   * focus and hover like a tooltip, on a touch tap as a drawer, and has no trigger of its own. **Text only** — for hints with links, buttons or
   * form controls omit `reference` and use the default icon trigger.
   */
  @Prop()
  @Type('string')
  readonly reference: string = ''

  /**
   * Preferred placement of the popup panel on desktop viewports.
   */
  @Prop()
  @OneOf(POPUP_PLACEMENTS)
  readonly placement: PopupPlacement = 'right'

  /**
   * State color of the trigger icon, the panel title and the title icon. The state also picks the icon shape
   * (info, success, warning, danger) and prefixes the trigger's accessible name with the state word.
   */
  @Prop()
  @OneOf(HINT_COLORS)
  readonly color: HintColor = 'info'

  /**
   * Title text displayed in the hint panel. **Required** (or the `title` slot): it names the dialog and tells the
   * user what the hint is about. Without one the hint falls back to a text-only panel and logs a warning.
   */
  @Prop()
  @Type('string')
  readonly label: string | undefined = undefined

  /**
   * @deprecated No effect: the close × is a localised ds-close. Will be removed in the next major.
   */
  @Prop()
  @Type('string')
  readonly closeLabel: string | undefined = undefined

  /**
   * Accessible label for the trigger button.
   * When omitted the label is localised from the language config.
   */
  @Prop()
  @Type('string')
  readonly triggerLabel: string | undefined = undefined

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentDidLoad(): void {
    this.wirePopupTrigger()
    if (!this.hasTitle) this.log('a hint requires a title: set `label` or the `title` slot')
  }

  componentDidUpdate(): void {
    this.wirePopupTrigger()
  }

  componentDidRender(): void {
    if (this.attachedReference !== this.reference) this.attachReference()
    this.syncDescription()
    if (this.presentReferenceDrawer) {
      this.presentReferenceDrawer = false
      this.drawerEl?.present()
    }
  }

  disconnectedCallback(): void {
    this.detachReference()
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('keydown', { target: 'document' })
  listenToKeyDown(ev: KeyboardEvent): void {
    if (!this.isOpen || this.isBelowLg) return
    if (isEscapeKey(ev)) {
      ev.stopPropagation()
      // Stops a surrounding native <dialog> (ds-modal, ds-drawer) from closing on the same Escape.
      ev.preventDefault()
      this.dismiss()
    }
  }

  @ListenToBreakpoints()
  listenToBreakpoint(breakpoints: DsBreakpoints): void {
    const wasBelowLg = this.isBelowLg
    this.isBelowLg = !breakpoints.lg
    if (wasBelowLg !== this.isBelowLg) {
      this.isOpen = false
    }
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /** Opens the hint panel. */
  @Method()
  async present(): Promise<void> {
    if (this.reference && this.isBelowLg) {
      this.openReferenceDrawer()
    } else if (this.reference) {
      await this.tooltipEl?.present()
    } else if (this.isBelowLg) {
      await this.drawerEl?.present()
    } else {
      await this.popupEl?.present()
    }
  }

  /** Closes the hint panel. */
  @Method()
  async dismiss(): Promise<void> {
    if (this.reference) {
      await this.tooltipEl?.dismiss()
      await this.drawerEl?.dismiss()
    } else if (this.isBelowLg) {
      await this.drawerEl?.dismiss()
    } else {
      await this.popupEl?.dismiss()
    }
  }

  /** Toggles the hint panel open or closed. */
  @Method()
  async toggle(): Promise<void> {
    return this.isOpen ? this.dismiss() : this.present()
  }

  /**
   * @internal
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.animated = state.animated
    this.language = state.language
    this.region = state.region
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleTriggerClick = (): void => {
    this.toggle()
  }

  private handleWillPresent = (): void => {
    this.isOpen = true
  }

  private handleWillDismiss = (): void => {
    this.isOpen = false
  }

  private handleCloseClick = (): void => {
    this.dismiss()
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private handleReferencePointerDown = (ev: PointerEvent): void => {
    this.lastPointerType = ev.pointerType
  }

  // iOS focuses nothing and hovers nothing on tap, so reference mode listens for the click itself.
  // A touch tap or any click at the touch breakpoint opens the drawer; elsewhere mouse and keyboard keep the tooltip.
  private handleReferenceClick = (): void => {
    if (this.isBelowLg || this.lastPointerType === 'touch') {
      this.openReferenceDrawer()
    } else {
      this.tooltipEl?.present()
    }
  }

  private openReferenceDrawer(): void {
    this.tooltipEl?.dismiss()
    this.presentReferenceDrawer = true
    this.referenceDrawer = true
  }

  // a tap never focuses the element, so the dialog would hand focus back to <body>: return it to the trigger
  private handleReferenceDrawerDidDismiss = (): void => {
    this.referenceDrawer = false
    const el = this.referenceEl
    if (el?.localName === 'ds-button') {
      ;(el as HTMLDsButtonElement).setFocus()
    } else {
      el?.focus()
    }
  }

  private handleOutsidePointer = (ev: PointerEvent): void => {
    const path = ev.composedPath()
    if ((this.referenceEl && path.includes(this.referenceEl)) || (this.tooltipEl && path.includes(this.tooltipEl)))
      return
    this.tooltipEl?.dismiss()
  }

  private attachReference(): void {
    this.detachReference()
    this.attachedReference = this.reference
    if (!this.reference) return

    const root = this.el.getRootNode() as Document | ShadowRoot
    const el = (root.querySelector?.(`[id="${this.reference}"]`) ??
      document.getElementById(this.reference)) as HTMLElement | null
    if (!el) {
      this.log(`reference "${this.reference}" not found`)
      return
    }
    this.referenceEl = el
    if (this.el.querySelector(INTERACTIVE_SELECTOR)) {
      this.log(
        'reference mode is text only: links, buttons and form controls are unreachable, use the default icon trigger',
      )
    }
    el.addEventListener('pointerdown', this.handleReferencePointerDown)
    el.addEventListener('click', this.handleReferenceClick)
    document.addEventListener('pointerdown', this.handleOutsidePointer)
  }

  /** The hint text is the referenced element's description (never its name); ds-button carries it across its shadow root. */
  private get descriptionText(): string {
    const state = alertState(this.color)
    const word = state && state !== 'info' ? `${i18nDsAlertState[this.language][state]}:` : ''
    const body = Array.from(this.el.childNodes)
      .filter(n => (n as Element).getAttribute?.('slot') !== 'title')
      .map(n => n.textContent ?? '')
      .join(' ')
    return [word, this.label || this.titleText, body].join(' ').replace(/\s+/g, ' ').trim()
  }

  private setDescription(el: HTMLElement, text: string): void {
    if (el.localName === 'ds-button') {
      ;(el as HTMLDsButtonElement).a11yDescription = text
      ;(el as HTMLDsButtonElement).hintColor = text ? this.color : ''
    } else if (text) {
      el.setAttribute('aria-description', text)
    } else {
      el.removeAttribute('aria-description')
    }
  }

  private syncDescription(): void {
    if (this.referenceEl) this.setDescription(this.referenceEl, this.descriptionText)
  }

  private detachReference(): void {
    if (this.referenceEl) this.setDescription(this.referenceEl, '')
    this.referenceEl?.removeEventListener('pointerdown', this.handleReferencePointerDown)
    this.referenceEl?.removeEventListener('click', this.handleReferenceClick)
    document.removeEventListener('pointerdown', this.handleOutsidePointer)
    this.referenceEl = undefined
    this.attachedReference = ''
  }

  private wirePopupTrigger(): void {
    if (!this.isBelowLg && this.popupEl && this.triggerButtonEl) {
      this.popupEl.trigger = this.triggerButtonEl
    }
  }

  // shortcut: read at render, a title added later needs a re-render; fine for static hint content
  private get hasTitle(): boolean {
    return !!(this.label || this.el.querySelector('[slot="title"], ds-hint-title'))
  }

  private get titleText(): string {
    return this.el.querySelector('[slot="title"]')?.textContent?.trim() ?? ''
  }

  private get resolvedTriggerLabel(): string {
    return this.triggerLabel || i18nDsHint[this.language].triggerLabel
  }

  /** Non-info states are named by their word first, so the trigger is not conveyed by color alone. */
  private get triggerName(): string {
    const state = alertState(this.color)
    return state && state !== 'info'
      ? `${i18nDsAlertState[this.language][state]}: ${this.resolvedTriggerLabel}`
      : this.resolvedTriggerLabel
  }

  private get dialogLabel(): string {
    return this.label || this.titleText || this.resolvedTriggerLabel
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  private renderReference() {
    return (
      <Host class={{ [`is-${this.color}`]: true, 'is-reference': true }}>
        {/* touch breakpoint: no hover/focus tooltip, a click opens the drawer like the trigger mode */}
        {!this.isBelowLg && (
          <ds-tooltip
            ref={el => (this.tooltipEl = el as HTMLDsTooltipElement)}
            reference={this.reference}
            placement={this.placement.split('-')[0] as TooltipPlacement}
            arrow
            describeTrigger={false}
          >
            {/* the slots live in one panel at a time: the drawer takes them while it is open */}
            {!this.referenceDrawer && (
              <div class="hint-content">
                <ds-icon name={alertStateIcon(this.color)} size="md" aria-hidden="true" />
                <div class="hint-main">
                  <div class="hint-header">
                    <div class="hint-title">{this.label || <slot name="title" />}</div>
                  </div>
                  <div class="hint-body">
                    <slot />
                  </div>
                </div>
              </div>
            )}
          </ds-tooltip>
        )}
        {this.referenceDrawer && (
          <ds-drawer
            ref={el => (this.drawerEl = el as HTMLDsDrawerElement)}
            closable={false}
            backdropDismiss
            label={this.dialogLabel}
            onDsWillPresent={this.handleWillPresent}
            onDsWillDismiss={this.handleWillDismiss}
            onDsDidDismiss={this.handleReferenceDrawerDidDismiss}
          >
            {this.renderContent()}
          </ds-drawer>
        )}
      </Host>
    )
  }

  /** × top right always (G12). Without a title the body takes the title's row, so no empty line sits above it. */
  private renderContent() {
    const close = <ds-close inverted onClick={this.handleCloseClick} />
    // fallback for the missing (required) title, kept so existing hints don't break
    if (!this.hasTitle) {
      return (
        <div class="hint-content">
          <div class="hint-header has-no-title">
            <div class="hint-body">
              <slot />
            </div>
            {close}
          </div>
        </div>
      )
    }
    return (
      <div class="hint-content">
        <div class="hint-header">
          <div class="hint-title">
            {(this.isBelowLg || this.referenceDrawer) && (
              <ds-icon name={alertStateIcon(this.color)} size="md" aria-hidden="true" />
            )}
            <span>{this.label || <slot name="title" />}</span>
          </div>
          {close}
        </div>
        <div class="hint-body">
          <slot />
        </div>
      </div>
    )
  }

  render() {
    if (this.reference) return this.renderReference()

    return (
      <Host class={{ [`is-${this.color}`]: true }}>
        <button
          id="trigger"
          part="trigger"
          type="button"
          aria-expanded={String(this.isOpen)}
          aria-haspopup="dialog"
          aria-label={this.triggerName}
          ref={el => (this.triggerButtonEl = el as HTMLButtonElement)}
          onClick={this.handleTriggerClick}
        >
          <ds-icon name={alertStateIcon(this.color)} aria-hidden="true" />
        </button>
        {this.isBelowLg ? (
          <ds-drawer
            ref={el => (this.drawerEl = el as HTMLDsDrawerElement)}
            closable={false}
            backdropDismiss
            label={this.dialogLabel}
            onDsWillPresent={this.handleWillPresent}
            onDsWillDismiss={this.handleWillDismiss}
          >
            {this.renderContent()}
          </ds-drawer>
        ) : (
          <ds-popup
            ref={el => (this.popupEl = el as HTMLDsPopupElement)}
            closable={false}
            placement={this.placement}
            arrow
            backdropDismiss
            label={this.dialogLabel}
            panelRole="dialog"
            onDsWillPresent={this.handleWillPresent}
            onDsWillDismiss={this.handleWillDismiss}
          >
            {this.renderContent()}
          </ds-popup>
        )}
      </Host>
    )
  }
}
