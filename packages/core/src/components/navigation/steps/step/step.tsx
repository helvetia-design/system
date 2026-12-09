import { Component, Element, Event, EventEmitter, h, Host, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  ListenToConfig,
  defaultConfig,
  type DsLanguage,
} from '@global'
import { Logger, type LogInstance, Required, Type, byTagName, directChildren } from '@utils'
import { i18nDsStep } from './step.i18n'

/**
 * Step is one item in a ds-steps list: a circle with the step number or a status mark, an optional label, and the connector line to the next step.
 *
 * In navigation mode the slotted `<a>` is the label and the only tap target, so it stays visible on mobile. Set `aria-current="step"
 * on the link of the current page: ds-steps reads it to mark the active step. A disabled step gets `aria-disabled` and `tabindex=-1` on
 * its link; ds-step restores the link's own values when `disabled` goes back to `false`. In panels mode the label is the tab's
 * accessible name, so it is hidden visually (not removed) on mobile.
 *
 * @slot - An `<a>` element in navigation mode.
 * @part circle - The round marker that shows the step number, a check mark when `done`, or an exclamation mark when `invalid`.
 * @part label - The step's text below the circle, or beside it when vertical. It comes from the `label` prop.
 * @part connector - The line from this step to the next one. It fills once this step is before the active step. In vertical layout ds-steps draws one continuous line instead.
 */
@Component({
  tag: 'ds-step',
  styleUrl: 'step.host.scss',
  shadow: true,
})
export class Step implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('step')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language

  private labelWarned = false
  private linkWarned = false
  private linkState?: { link: HTMLAnchorElement; tabindex: string | null; ariaDisabled: string | null }

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Index of the active step. Used to determine connector fill state.
   * Set by the parent ds-steps.
   * @internal
   */
  @Prop({ mutable: true })
  @Type('number')
  activeIndex: number = 0

  /**
   * If `true`, the step cannot be selected.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * If `true`, the step is completed. Shows a checkmark icon in the circle.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly done: boolean = false

  /**
   * If `true`, the step is hidden from the layout.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly hidden: boolean = false

  /**
   * 1-based position index. Set by the parent ds-steps.
   * @internal
   */
  @Prop({ mutable: true })
  @Type('number')
  index: number = 0

  /**
   * If `true`, the step has an error. Shows an exclamation mark in the circle.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly invalid: boolean = false

  /**
   * Visible text label displayed below the circle. It is the accessible name of the tab in panels mode, so set it there; without it a
   * visually hidden "Step n" is used and a warning is logged. Unused in navigation mode (the slotted `<a>` is the label).
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * Unique name that links this step to a ds-step-panel[for] of the same value.
   */
  @Prop({ reflect: true })
  @Required()
  @Type('string')
  readonly name!: string

  /**
   * Set by ds-steps on the last visible step, which has no connector to a next step.
   * @internal
   */
  @Prop({ mutable: true })
  @Type('boolean')
  last: boolean = false

  /**
   * Set by ds-steps. When true, renders in navigation mode (slotted <a>).
   * @internal
   */
  @Prop({ mutable: true })
  @Type('boolean')
  navigation: boolean = false

  /**
   * If `true`, this step is currently selected. Set by the parent ds-steps.
   * @internal
   */
  @Prop({ mutable: true, reflect: true })
  @Type('boolean')
  selected: boolean = false

  /**
   * Set by ds-steps. When true, renders in vertical layout.
   * @internal
   */
  @Prop({ mutable: true })
  @Type('boolean')
  vertical: boolean = false

  /**
   * Emitted when the user clicks this step (panels mode only).
   */
  @Event() dsStepSelect!: EventEmitter<{ name: string }>

  /**
   * @internal
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.language = state.language
  }

  connectedCallback() {
    this.syncLink()
  }

  componentDidRender() {
    this.syncLink()
    this.warnMissingNames()
  }

  disconnectedCallback() {
    this.restoreLink()
  }

  /**
   * PROPERTY VALIDATION
   * ------------------------------------------------------
   */

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private blockLinkClick = (ev: Event) => {
    ev.preventDefault()
    ev.stopImmediatePropagation()
  }

  private handleClick = (ev: MouseEvent) => {
    if (this.disabled) return
    ev.preventDefault()
    this.dsStepSelect.emit({ name: this.name })
  }

  private handleKeyDown = (ev: KeyboardEvent) => {
    if (this.disabled) return
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault()
      this.dsStepSelect.emit({ name: this.name })
    }
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private getLink(): HTMLAnchorElement | null {
    return directChildren<HTMLAnchorElement>(this.el, byTagName('A'))[0] ?? null
  }

  /** Disables the slotted link in navigation mode, remembering only what this method changed. */
  private syncLink() {
    const link = this.getLink()
    if (this.linkState && this.linkState.link !== link) this.restoreLink()
    if (!link) return
    if (this.navigation && this.disabled) {
      if (!this.linkState) {
        this.linkState = {
          link,
          tabindex: link.getAttribute('tabindex'),
          ariaDisabled: link.getAttribute('aria-disabled'),
        }
        link.addEventListener('click', this.blockLinkClick, true)
      }
      link.setAttribute('aria-disabled', 'true')
      link.setAttribute('tabindex', '-1')
    } else {
      this.restoreLink()
    }
  }

  private restoreLink() {
    if (!this.linkState) return
    const { link, tabindex, ariaDisabled } = this.linkState
    link.removeEventListener('click', this.blockLinkClick, true)
    if (tabindex === null) link.removeAttribute('tabindex')
    else link.setAttribute('tabindex', tabindex)
    if (ariaDisabled === null) link.removeAttribute('aria-disabled')
    else link.setAttribute('aria-disabled', ariaDisabled)
    this.linkState = undefined
  }

  private hasPanels(): boolean {
    return !!this.el.parentElement && directChildren(this.el.parentElement, byTagName('DS-STEP-PANEL')).length > 0
  }

  private fallbackLabel(): string {
    return i18nDsStep[this.language].stepFallback.replace('{n}', String(this.index))
  }

  private warnMissingNames() {
    if (this.index < 1) return
    if (!this.navigation && !this.label && this.hasPanels() && !this.labelWarned) {
      this.labelWarned = true
      console.warn(`[ds-step] \`label\` is missing; using "${this.fallbackLabel()}" as accessible name.`)
    }
    if (this.navigation && !this.getLink() && !this.linkWarned) {
      this.linkWarned = true
      console.warn('[ds-step] Navigation mode needs a slotted `<a>`; the `label` prop is not rendered.')
    }
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const hostClass = {
      'is-selected': this.selected,
      'is-done': this.done,
      'is-invalid': this.invalid,
      'is-disabled': this.disabled,
      'is-hidden': this.hidden,
      'is-navigation': this.navigation,
      'is-vertical': this.vertical,
      'is-last': this.last,
      'is-filled': this.index > 0 && this.index < this.activeIndex,
    }

    const circleContent = this.done ? (
      <ds-icon name="check" aria-hidden="true" />
    ) : this.invalid ? (
      <span class="step-invalid" aria-hidden="true">
        !
      </span>
    ) : (
      <span class="step-number" aria-hidden="true">
        {this.index}
      </span>
    )

    const i18n = i18nDsStep[this.language]
    // done wins over invalid, matching the circle
    const statusText = this.done ? i18n.done : this.invalid ? i18n.invalid : ''
    const status = statusText ? <span class="step-status">, {statusText}</span> : null

    if (this.navigation) {
      return (
        <Host role="listitem" class={hostClass}>
          <span class="circle" part="circle" aria-hidden="true">
            {circleContent}
          </span>
          <slot onSlotchange={() => this.syncLink()} />
          {status}
          <span class="connector" part="connector" aria-hidden="true" />
        </Host>
      )
    }

    return (
      <Host
        role="tab"
        class={hostClass}
        aria-selected={String(this.selected)}
        aria-disabled={this.disabled ? 'true' : null}
        tabIndex={this.disabled ? -1 : this.selected ? 0 : -1}
        onClick={this.handleClick}
        onKeyDown={this.handleKeyDown}
      >
        <span class="circle" part="circle">
          {circleContent}
        </span>
        <span class={{ 'step-label': true, 'is-fallback': !this.label }} part="label">
          {this.label || this.fallbackLabel()}
          {status}
        </span>
        <span class="connector" part="connector" aria-hidden="true" />
      </Host>
    )
  }
}
