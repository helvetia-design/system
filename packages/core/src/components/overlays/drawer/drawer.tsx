import { Component, Element, Event, EventEmitter, h, Host, Method, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface, DsConfigObserver, DsConfigState, ListenToConfig } from '@global'
import {
  Logger,
  type LogInstance,
  ScrollHandler,
  wait,
  motionDurationMs,
  OneOf,
  Type,
  resolveContainer,
  resolveDialogName,
  warnDeprecatedContainer,
  queueTransition,
} from '@utils'
import { DrawerPresentDetail, DrawerDismissDetail, DRAWER_CONTAINERS, DrawerContainer } from './drawer.interfaces'

/**
 * Drawer displays a panel that slides up from the bottom of the screen.
 * Uses the native dialog element for accessible top-layer rendering, built-in focus management,
 * and Escape-key handling.
 *
 * @slot - The drawer content.
 * @part dialog - The native dialog element.
 * @part close  - The optional close button (visible when closable).
 * @attachment ds-close top-right - Close button rendered when `closable` is true, inset by `--drawer-close-inset` from the container's top-end corner.
 */
@Component({
  tag: 'ds-drawer',
  styleUrl: 'drawer.host.scss',
  shadow: true,
})
export class Drawer implements DsComponentInterface, DsConfigObserver {
  private dialogEl: HTMLDialogElement | undefined
  private pointerDownOnBackdrop = false
  private scrollHandler = new ScrollHandler()
  private transitionQueue: Promise<void> = Promise.resolve()

  log!: LogInstance

  @Logger('drawer')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() animated = true
  @State() isOpen = false
  @State() dialogName = ''

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the drawer is open.
   */
  @Prop({ reflect: true, mutable: true })
  @Type('boolean')
  open: boolean = false

  @Watch('open')
  openChanged(newValue: boolean) {
    newValue ? this.runOpen() : this.runClose()
  }

  /**
   * If `true`, the drawer can be dismissed via the Escape key and shows a close button.
   */
  @Prop()
  @Type('boolean')
  readonly closable: boolean = true

  /**
   * If `true`, clicking the backdrop (outside the panel) dismisses the drawer.
   */
  @Prop()
  @Type('boolean')
  readonly backdropDismiss: boolean = true

  /**
   * Accessible label for the drawer dialog (sets aria-label on the dialog element).
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * Sets the inner content container width. Accepts `'page'` (default), `'narrow'` or `'full'`.
   * Matches the `ds-container` sizing variants.
   * The values `'default'`, `'compact'` and `'fluid'` are deprecated, use `'page'`, `'narrow'` and `'full'`. Removed in next major.
   */
  @Prop()
  @OneOf(DRAWER_CONTAINERS)
  readonly container?: DrawerContainer

  @Watch('container')
  containerChanged(value?: string) {
    warnDeprecatedContainer(this.el, 'ds-drawer', value)
  }

  /** Emitted before the drawer opens. */
  @Event() dsWillPresent!: EventEmitter<DrawerPresentDetail>

  /** Emitted after the drawer is fully open. */
  @Event() dsDidPresent!: EventEmitter<DrawerPresentDetail>

  /** Emitted before the drawer closes. */
  @Event() dsWillDismiss!: EventEmitter<DrawerDismissDetail>

  /** Emitted after the drawer is fully closed. */
  @Event() dsDidDismiss!: EventEmitter<DrawerDismissDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback(): void {
    this.scrollHandler.connect()
  }

  componentWillLoad(): void {
    warnDeprecatedContainer(this.el, 'ds-drawer', this.container)
  }

  componentDidLoad(): void {
    if (this.open) {
      this.runOpen()
    }
  }

  disconnectedCallback(): void {
    this.scrollHandler.disconnect()
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /** Opens the drawer. */
  @Method()
  async present(): Promise<void> {
    this.open = true
  }

  /** Closes the drawer. */
  @Method()
  async dismiss(): Promise<void> {
    this.open = false
  }

  /**
   * @internal
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.animated = state.animated
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleCancel = (ev: Event): void => {
    ev.preventDefault()
    if (this.closable) {
      this.open = false
    }
  }

  private handleNativeClose = (): void => {
    // Re-enter the top layer if the browser closed the dialog unexpectedly.
    if (this.open) {
      this.dialogEl?.showModal()
    }
  }

  private handlePointerDown = (ev: PointerEvent): void => {
    this.pointerDownOnBackdrop = ev.target === this.dialogEl
  }

  private handleBackdropClick = (ev: MouseEvent): void => {
    const startedOnBackdrop = this.pointerDownOnBackdrop
    this.pointerDownOnBackdrop = false
    if (this.backdropDismiss && startedOnBackdrop && ev.target === this.dialogEl) {
      this.open = false
    }
  }

  private handleCloseClick = (): void => {
    this.open = false
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private handleTransitionError = (error: unknown): void => {
    this.log('transition failed', error)
    this.open = !!this.dialogEl?.open
  }

  private runOpen(): void {
    this.transitionQueue = queueTransition(this.transitionQueue, () => this.doOpen(), this.handleTransitionError)
  }

  private runClose(): void {
    this.transitionQueue = queueTransition(this.transitionQueue, () => this.doClose(), this.handleTransitionError)
  }

  private async doOpen(): Promise<void> {
    if (this.dialogEl?.open) return
    this.dsWillPresent.emit()
    this.dialogName = resolveDialogName(this.el, this.label, 'ds-drawer')
    // the state only renders after showModal() has moved focus into the dialog
    if (this.dialogName) this.dialogEl?.setAttribute('aria-label', this.dialogName)
    this.dialogEl?.showModal()
    // APG: initial focus on the dialog itself — showModal() otherwise focuses ds-close (ring + tooltip on open).
    // Focus inside our own shadow tree is that default pick; a consumer `autofocus` element is light DOM (activeElement null) and wins.
    if (this.el.shadowRoot?.activeElement) this.dialogEl?.focus()
    this.scrollHandler.disable()
    this.isOpen = true
    if (this.animated) await wait(motionDurationMs(this.el, 'moderate'))
    this.dsDidPresent.emit()
  }

  private async doClose(): Promise<void> {
    if (!this.dialogEl?.open) return
    this.dsWillDismiss.emit()
    this.isOpen = false
    if (this.animated) await wait(motionDurationMs(this.el, 'moderate'))
    this.dialogEl?.close()
    this.scrollHandler.enable()
    this.dsDidDismiss.emit()
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    return (
      <Host class={{ 'is-open': this.isOpen, 'is-animated': this.animated }}>
        <dialog
          part="dialog"
          // Focusable programmatically only (initial focus, see doOpen); not in the Tab order.
          tabindex={-1}
          ref={el => (this.dialogEl = el as HTMLDialogElement)}
          aria-label={this.label || this.dialogName || undefined}
          onPointerDown={this.handlePointerDown}
          onClick={this.handleBackdropClick}
          onCancel={this.handleCancel}
          onClose={this.handleNativeClose}
        >
          <div
            class={{
              'ds-container': true,
              [`is-${resolveContainer(this.container)}`]: !!this.container,
            }}
          >
            {this.closable && <ds-close part="close" onClick={this.handleCloseClick} />}
            <slot />
          </div>
        </dialog>
      </Host>
    )
  }
}
