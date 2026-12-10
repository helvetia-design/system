import { Component, Element, Event, EventEmitter, h, Host, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import {
  inheritAttributes,
  normalizeDeprecatedTShirtSize,
  Logger,
  type LogInstance,
  getSlottedText,
  hasValue,
  ListenToResize,
  OneOf,
  Type,
} from '@utils'
import {
  TAG_COLORS,
  TAG_SIZES,
  type TagColor,
  type TagSize,
  type TagChangeDetail,
  type TagCloseClickDetail,
} from './tag.interfaces'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  DsLanguage,
  ListenToConfig,
  defaultConfig,
} from '@global'
import { i18nTag } from './tag.i18n'

/**
 * Tag answers "what is it?": a category, a removable choice, a filter toggle or a box label. Often several.
 * Use `ds-status-label` for a state and `ds-badge` for a count.
 *
 * @slot - The tag label text.
 * @part label - The tag text element.
 * @part icon - The leading icon.
 * @part check - The check icon of a selected `selectable` tag.
 * @part button - The toggle button of a `selectable` tag.
 * @part count - The count segment at the right end.
 */
@Component({
  tag: 'ds-tag',
  styleUrl: 'tag.host.scss',
  shadow: true,
})
export class Tag implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('tag')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language

  private inheritedAttributesClose: { [k: string]: any } = {}
  private labelEl?: HTMLElement
  private textObserver?: MutationObserver

  private tooltipPresented = false

  @State() truncated = false
  @State() text = ''

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true`, a remove button (✕) is shown on the right. Only on base; ignored on sm, lg, `selectable` and `count` tags.
   */
  @Prop()
  @Type('boolean')
  readonly closable: boolean = false

  /**
   * The color of the tag. Defaults to `grey`.
   */
  @Prop()
  @OneOf(TAG_COLORS)
  readonly color?: TagColor

  /**
   * The number shown in a flush segment at the right end of the tag.
   */
  @Prop()
  @Type('number')
  readonly count?: number

  /**
   * Accessible text for the count (e.g. "12 vehicles"), read instead of the bare number. Without it the number is read after the text ("Auto 12").
   */
  @Prop()
  @Type('string')
  readonly countLabel: string = ''

  /**
   * If `true`, the tag is not interactive and has no remove button.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * Name of the icon shown left of the text.
   */
  @Prop()
  @Type('string')
  readonly icon: string = ''

  /**
   * If `true`, the tag is a toggle button (`aria-pressed`) that flips `selected` on click.
   */
  @Prop()
  @Type('boolean')
  readonly selectable: boolean = false

  /**
   * If `true`, the selectable tag is selected (blue with a check). Updated on user activation.
   */
  @Prop({ mutable: true, reflect: true })
  @Type('boolean')
  selected: boolean = false

  /**
   * The size of the tag element. `md` is a deprecated alias of `base`.
   */
  @Prop()
  @OneOf(TAG_SIZES)
  readonly size?: TagSize

  /**
   * Emitted when the remove button got clicked.
   */
  @Event() dsCloseClick!: EventEmitter<TagCloseClickDetail>

  /**
   * Emitted when the user toggles a `selectable` tag. The detail is the new `selected` value.
   */
  @Event() dsChange!: EventEmitter<TagChangeDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback(): void {
    this.updateText()
    if (typeof MutationObserver === 'undefined') return
    this.textObserver = new MutationObserver(() => this.handleSlotChange())
    this.textObserver.observe(this.el, { characterData: true, childList: true, subtree: true })
  }

  disconnectedCallback(): void {
    this.textObserver?.disconnect()
  }

  componentWillLoad() {
    this.inheritedAttributesClose = inheritAttributes(this.el, ['tabindex'])
    this.updateText()

    if (this.size === 'md') {
      console.warn('[ds-tag] The size "md" is deprecated. Please use "base" instead.')
    }
    const { selectable, closable, count } = this.getFeatures()
    const size = this.getSize()
    if (size === 'lg' && hasValue(this.count)) {
      console.warn('[ds-tag] `count` is ignored on size "lg". Use "sm" or "base".')
    }
    if (size === 'lg' && this.selectable) {
      console.warn('[ds-tag] `selectable` is ignored on size "lg". Use "sm" or "base".')
    }
    if (count && (this.selectable || this.closable)) {
      console.warn('[ds-tag] A tag with `count` can not be `selectable` or `closable`. The count wins.')
    } else if (selectable && this.closable) {
      console.warn('[ds-tag] `selectable` and `closable` can not be combined. The tag is selectable only.')
    } else if (!closable && this.closable && !this.disabled && !selectable && (size === 'sm' || size === 'lg')) {
      console.warn('[ds-tag] `closable` only works on size "base". It is ignored on "sm" and "lg".')
    }
  }

  componentDidLoad() {
    this.checkTruncation()
    if (this.text === '' && !hasValue(this.icon) && !hasValue(this.count)) {
      console.warn('[ds-tag] The tag is empty. Slot a text, or set an `icon` or a `count`.')
    }
  }

  componentDidRender() {
    // The tooltip only listens for focus once attached: if the pill was already keyboard-focused when it got
    // truncated, present it now instead of waiting for a re-focus.
    const focused = this.el.shadowRoot?.activeElement
    if (this.truncated && !this.tooltipPresented && focused?.matches(':focus-visible')) {
      this.tooltipPresented = true
      this.el.shadowRoot?.querySelector('ds-tooltip')?.present()
    }
    if (!this.truncated) this.tooltipPresented = false
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * @internal define config for the component
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.language = state.language
  }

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

  private handleToggle = () => {
    if (this.disabled) return
    this.selected = !this.selected
    this.dsChange.emit(this.selected)
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private getSize() {
    const size = normalizeDeprecatedTShirtSize(this.size) || ''
    return size === 'md' ? 'base' : size
  }

  /** Which features apply: lg is display-only (text + icon), closable is base only, count wins over selectable and closable. */
  private getFeatures() {
    const size = this.getSize()
    const count = hasValue(this.count) && size !== 'lg'
    const selectable = this.selectable && size !== 'lg' && !count
    const closable = this.closable && !this.disabled && !selectable && !count && size !== 'sm' && size !== 'lg'
    return { count, selectable, closable }
  }

  /** The tag text, kept in state so the remove button name and the tooltip follow slot changes. */
  private updateText() {
    this.text = getSlottedText(this.el).trim()
  }

  private handleSlotChange = () => {
    this.updateText()
    this.checkTruncation()
  }

  private checkTruncation = () => {
    const el = this.labelEl
    if (!el) return
    const next = el.scrollWidth > el.clientWidth
    // Never drop the tabindex while the label has focus (WCAG 2.4.3) — re-checked on blur.
    if (!next && this.truncated && this.el.shadowRoot?.activeElement === el) return
    this.truncated = next
  }

  /** Localised "Remove <text>" in the word order of the language; without text ds-close names itself. */
  private get closeLabel(): string | undefined {
    return this.text ? i18nTag[this.language].remove.replace('{text}', this.text) : undefined
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const size = this.getSize()
    const { closable, selectable, count: hasCount } = this.getFeatures()

    const icon = hasValue(this.icon) ? <ds-icon part="icon" name={this.icon} aria-hidden="true"></ds-icon> : ''
    const label = (
      <span
        id="label"
        part="label"
        // A selectable tag is already focusable through its button.
        tabindex={this.truncated && !selectable ? '0' : undefined}
        ref={el => (this.labelEl = el)}
        onBlur={this.checkTruncation}
      >
        <slot onSlotchange={this.handleSlotChange} />
      </span>
    )
    // The space keeps "Auto 12" readable as a name.
    const hasCountLabel = hasValue(this.countLabel)
    const count = hasCount
      ? [
          ' ',
          <span part="count" aria-hidden={hasCountLabel ? 'true' : undefined}>
            {new Intl.NumberFormat(this.language).format(Number(this.count))}
          </span>,
          hasCountLabel ? <span class="sr-only">{this.countLabel}</span> : '',
        ]
      : ''
    const tooltip = this.truncated ? (
      <ds-tooltip reference={selectable ? 'button' : 'label'}>{this.text}</ds-tooltip>
    ) : (
      ''
    )

    return (
      <Host
        class={{
          [`is-${this.color}`]: hasValue(this.color),
          [`is-${size}`]: hasValue(size),
          'is-closable': closable,
          'is-disabled': this.disabled,
          'is-selectable': selectable,
          'is-selected': selectable && this.selected,
          'has-count': hasCount,
        }}
      >
        {selectable ? (
          <button
            id="button"
            part="button"
            type="button"
            aria-pressed={String(this.selected)}
            disabled={this.disabled}
            onClick={this.handleToggle}
          >
            {icon}
            {label}
            {this.selected ? <ds-icon part="check" name="check" aria-hidden="true"></ds-icon> : ''}
            {count}
          </button>
        ) : (
          [
            icon,
            label,
            closable ? (
              <ds-close
                {...this.inheritedAttributesClose}
                action="remove"
                closeLabel={this.closeLabel}
                subject={this.text}
                onClick={(ev: MouseEvent) => this.dsCloseClick.emit(ev)}
              ></ds-close>
            ) : (
              ''
            ),
            count,
          ]
        )}
        {tooltip}
      </Host>
    )
  }
}
