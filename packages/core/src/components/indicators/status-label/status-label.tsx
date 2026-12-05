import { Component, Element, h, Host, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import { directChildren, Logger, type LogInstance, hasValue, ListenToResize, OneOf, Type } from '@utils'
import {
  STATUS_LABEL_COLORS,
  STATUS_LABEL_SIZES,
  type StatusLabelColor,
  type StatusLabelSize,
} from './status-label.interfaces'

/**
 * Status label answers "what state?": one per item, never clickable and not a live region.
 * Use `ds-tag` for categories and `ds-badge` for counts.
 *
 * @slot - The status text.
 * @slot badge - One icon-only `ds-badge` pinned to the top-right corner. A native `<button>` wrapping the badge makes it interactive.
 * @part label - The text element.
 * @part icon - The leading icon.
 * @attachment ds-badge top-right - Optional icon-only badge in the `badge` slot, centered on the top-right corner.
 */
@Component({
  tag: 'ds-status-label',
  styleUrl: 'status-label.host.scss',
  shadow: true,
})
export class StatusLabel implements DsComponentInterface {
  log!: LogInstance

  @Logger('status-label')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  private labelEl?: HTMLElement

  @State() truncated = false
  @State() text = ''

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * The color of the status label. Apps: grey, info, success, warning, danger. Website: purple, red, yellow, green (light/dark) and primary-dark.
   */
  @Prop({ reflect: true })
  @OneOf(STATUS_LABEL_COLORS)
  readonly color?: StatusLabelColor

  /**
   * The size of the status label.
   */
  @Prop({ reflect: true })
  @OneOf(STATUS_LABEL_SIZES)
  readonly size?: StatusLabelSize

  /**
   * Name of the icon shown before the text, in the text color.
   */
  @Prop()
  @Type('string')
  readonly icon: string = ''

  /**
   * Accessible text for an icon-only status label (visually hidden).
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad() {
    this.updateText()
    if (hasValue(this.icon) && this.text === '' && !hasValue(this.label)) {
      console.warn('[ds-status-label] An icon-only status label needs a `label` for screen readers.')
    }
  }

  componentDidLoad() {
    this.checkTruncation()
    this.checkBadges()
    if (this.text === '' && !hasValue(this.icon)) {
      console.warn('[ds-status-label] The status label is empty. Slot a text or set an `icon`.')
    }
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * @internal Listens to resize events and re-checks the truncation.
   */
  @Method()
  @ListenToResize()
  async listenToResize(): Promise<void> {
    this.checkTruncation()
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleSlotChange = () => {
    this.updateText()
    this.checkTruncation()
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  /** The status text (without the badge slot), kept in state so tooltip and icon-only follow slot changes. */
  private updateText() {
    // Comment nodes (Stencil's content markers) carry data in textContent — only text and elements count
    this.text = Array.from(this.el.childNodes)
      .filter(
        n => (n.nodeType === Node.TEXT_NODE || n.nodeType === Node.ELEMENT_NODE) && (n as Element).slot !== 'badge',
      )
      .map(n => n.textContent ?? '')
      .join('')
      .trim()
  }

  private checkTruncation = () => {
    const el = this.labelEl
    if (!el) return
    const next = el.scrollWidth > el.clientWidth
    // Never drop the tabindex while the label has focus (WCAG 2.4.3) — re-checked on blur.
    if (!next && this.truncated && this.el.shadowRoot?.activeElement === el) return
    this.truncated = next
  }

  private checkBadges = () => {
    const slotted = directChildren(this.el, child => child.getAttribute('slot') === 'badge')
    if (slotted.length > 1) {
      console.warn('[ds-status-label] Only one badge fits the `badge` slot.')
    }

    // A dot says nothing next to a status text. It still renders, the consumer decides.
    const isDot = slotted.some(el => {
      const badge = (el.matches('ds-badge') ? el : el.querySelector('ds-badge')) as HTMLDsBadgeElement | null
      if (!badge) return false
      const has = (prop: 'value' | 'icon') => hasValue(badge[prop]) || hasValue(badge.getAttribute(prop))
      return !has('value') && !has('icon') && badge.getAttribute('color') !== 'done'
    })
    if (isDot) {
      console.warn('[ds-status-label] A dot badge is not allowed in the `badge` slot. Give the badge an `icon`.')
    }
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const iconOnly = hasValue(this.icon) && this.text === ''

    return (
      <Host
        class={{
          [`is-${this.color}`]: hasValue(this.color),
          [`is-${this.size}`]: hasValue(this.size),
          'is-icon-only': iconOnly,
        }}
      >
        {hasValue(this.icon) ? <ds-icon part="icon" name={this.icon} aria-hidden="true"></ds-icon> : ''}
        <span
          id="label"
          part="label"
          tabindex={this.truncated ? '0' : undefined}
          ref={el => (this.labelEl = el)}
          onBlur={this.checkTruncation}
        >
          <slot onSlotchange={this.handleSlotChange}></slot>
        </span>
        {iconOnly && hasValue(this.label) ? <span class="sr-only">{this.label}</span> : ''}
        <slot name="badge" onSlotchange={this.checkBadges}></slot>
        {this.truncated ? <ds-tooltip reference="label">{this.text}</ds-tooltip> : ''}
      </Host>
    )
  }
}
