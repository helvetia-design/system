import {
  AttrDeserialize,
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Host,
  Listen,
  Method,
  Prop,
  State,
  Watch,
} from '@stencil/core'
import { AttachInternals, HTMLStencilElement } from '@stencil/core/internal'
import {
  defaultConfig,
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  DsLanguage,
  ListenToConfig,
} from '@global'
import {
  ariaBooleanToString,
  deserializeBooleanAttribute,
  getSlottedText,
  hasValue,
  inheritAttributes,
  Logger,
  type Attributes,
  type LogInstance,
  OneOf,
  Required,
  Type,
} from '@utils'
import {
  BUTTON_ELEMENT_TYPES,
  BUTTON_TARGETS,
  type ButtonElementType,
  type ButtonTarget,
} from '../button/button.interfaces'
import { i18nDsSpinner } from '../../indicators/spinner/spinner.i18n'
import {
  BRAND_BUTTON_COLORS,
  BRAND_BUTTON_SIZES,
  type BrandButtonClickDetail,
  type BrandButtonBlurDetail,
  type BrandButtonColor,
  type BrandButtonFocusDetail,
  type BrandButtonNavigateDetail,
  type BrandButtonSize,
} from './brand-button.interfaces'

/**
 * Brand button is a brand-colored tile with a brand icon above its label, for triggering actions, submitting forms or navigating.
 *
 * @slot - Label text, shown below the icon. Rendered inside a `<span part="label">` wrapper.
 * @part native - The native `<button>` or `<a>` element.
 * @part icon - The brand icon above the label.
 * @part spinner - The loading spinner shown in the icon's place when `loading` is true.
 * @part label - The text label wrapper (`<span>`).
 */
@Component({
  tag: 'ds-brand-button',
  styleUrl: 'brand-button.host.scss',
  // delegatesFocus: host.focus() reaches the native control, so overlays can return focus to a ds-brand-button trigger
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class BrandButton implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('brand-button')
  createLogger(log: LogInstance) {
    this.log = log
  }

  private inheritAttributes: Attributes = {}
  @AttachInternals() internals!: ElementInternals

  @Element() el!: HTMLStencilElement

  @State() private fieldsetDisabled = false
  @State() language: DsLanguage = defaultConfig.language
  @State() announcement = ''
  @State() hasLabel = false
  @State() ariaExpanded?: string

  private expandedObserver?: MutationObserver

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * The brand color of the tile and its icon.
   */
  @Prop()
  @OneOf(BRAND_BUTTON_COLORS)
  readonly color: BrandButtonColor = 'purple'

  /**
   * The brand icon shown above the label. Accepts either a URL to an SVG file or raw `<svg>` markup.
   */
  @Prop()
  @Required()
  @Type('string')
  readonly icon: string = ''

  /**
   * Size of the brand icon and tile. Unset renders the base size.
   */
  @Prop()
  @OneOf(BRAND_BUTTON_SIZES)
  readonly size?: BrandButtonSize

  /**
   * The type of button.
   */
  @Prop({ reflect: true })
  @Required()
  @OneOf(BUTTON_ELEMENT_TYPES)
  readonly elementType: ButtonElementType = 'button'

  /**
   * If `true`, the user cannot interact with the button.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  @AttrDeserialize('disabled')
  private deserializeDisabled(value: unknown): boolean {
    return deserializeBooleanAttribute(value)
  }

  /**
   * Specifies the URL of the page the link goes to.
   */
  @Prop()
  @Type('string')
  readonly href: string = ''

  /**
   * Specifies where to display the linked URL.
   * Only applies when an `href` is provided.
   */
  @Prop()
  @Required()
  @OneOf(BUTTON_TARGETS)
  readonly target: ButtonTarget = '_self'

  /**
   * Specifies the relationship of the target object to the link object.
   * The value is a space-separated list of [link types](https://developer.mozilla.org/en-US/docs/Web/HTML/Link_types).
   */
  @Prop()
  @Type('string')
  readonly rel: string = ''

  /**
   * Instructs browsers to download the URL instead of navigating to it.
   * A value is used as the pre-filled file name.
   */
  @Prop()
  @Type('string')
  readonly download?: string

  /**
   * If `true` a loading spinner replaces the icon.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly loading: boolean = false
  @Watch('loading')
  loadingChanged() {
    this.announcement = this.getAnnouncement()
  }

  @AttrDeserialize('loading')
  private deserializeLoading(value: unknown): boolean {
    return deserializeBooleanAttribute(value)
  }

  /**
   * Maps to `aria-controls` on the native element.
   */
  @Prop({ attribute: 'a11y-controls' })
  @Type('string')
  readonly a11yControls: string = ''

  /**
   * Maps to `aria-current` on the native element, e.g. `page`.
   */
  @Prop({ attribute: 'a11y-current', mutable: true })
  @Type('string')
  a11yCurrent: string = ''

  /**
   * Maps to `aria-label` on the native element. Overrides the label text as accessible name.
   */
  @Prop({ attribute: 'a11y-label' })
  @Type('string')
  readonly a11yLabel: string = ''

  /**
   * Maps to `aria-haspopup` on the native element.
   */
  @Prop({ attribute: 'a11y-haspopup', mutable: true })
  @Type('string')
  a11yHaspopup: string = ''

  /**
   * Emitted when the button has been clicked.
   */
  @Event() dsClick!: EventEmitter<BrandButtonClickDetail>

  /**
   * Emitted when the link has been clicked. Only with `href`.
   */
  @Event() dsNavigate!: EventEmitter<BrandButtonNavigateDetail>

  /**
   * Emitted when the button has focus.
   */
  @Event() dsFocus!: EventEmitter<BrandButtonFocusDetail>

  /**
   * Emitted when the button loses focus.
   */
  @Event() dsBlur!: EventEmitter<BrandButtonBlurDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback() {
    // ds-popup sets and toggles aria-expanded on the host; mirror it to the native control
    this.ariaExpanded = this.el.getAttribute('aria-expanded') ?? undefined
    // no MutationObserver in SSR mock-doc (hydrate); nothing toggles there anyway
    if (typeof MutationObserver === 'undefined') return
    this.expandedObserver = new MutationObserver(() => {
      this.ariaExpanded = this.el.getAttribute('aria-expanded') ?? undefined
    })
    this.expandedObserver.observe(this.el, { attributes: true, attributeFilter: ['aria-expanded'] })
  }

  disconnectedCallback() {
    this.expandedObserver?.disconnect()
  }

  componentWillLoad() {
    this.inheritAttributes = inheritAttributes(this.el, [
      'title',
      'aria-label',
      'aria-controls',
      'aria-current',
      'aria-hidden',
      'tabindex',
      'aria-haspopup',
    ])

    if (!this.a11yCurrent && this.inheritAttributes['aria-current']) {
      this.a11yCurrent = this.inheritAttributes['aria-current']
    }
    delete this.inheritAttributes['aria-current']

    if (this.el.hasAttribute('ds-popup') && !this.a11yHaspopup) {
      this.a11yHaspopup = 'true'
    }

    this.hasLabel = !!getSlottedText(this.el).trim()
    this.warnWithoutName()
    this.announcement = this.getAnnouncement()
  }

  formDisabledCallback(disabled: boolean) {
    this.fieldsetDisabled = disabled
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('click', { capture: true, target: 'document' })
  listenToClick(ev: UIEvent) {
    if (this.isInert && ev.target && ev.target === this.el) {
      ev.preventDefault()
      ev.stopPropagation()
    }
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * Applies the global config (language for the loading announcement).
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.language = state.language
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private get isDisabled() {
    return this.disabled || this.fieldsetDisabled
  }

  // the icon is decorative, so without text or a11yLabel the control would be nameless
  private warnWithoutName() {
    if (!this.getAriaLabel() && !this.hasLabel) {
      console.warn('[ds-brand-button] The button has no accessible name. Slot label text or set `a11yLabel`.')
    }
  }

  // snapshot of "<accessible name>, <loading text>" taken when loading turns true
  private getAnnouncement() {
    if (!this.loading) return ''
    const text = getSlottedText(this.el).trim()
    const name = (this.getAriaLabel() || text).trim()
    const loading = i18nDsSpinner[this.language].loading
    return name ? `${name}, ${loading}` : loading
  }

  // title only names the button when it has no visible text
  private getAriaLabel(): string | undefined {
    return (
      this.a11yLabel ||
      this.inheritAttributes['aria-label'] ||
      (this.hasLabel ? undefined : this.inheritAttributes['title']) ||
      undefined
    )
  }

  // loading keeps the native control focusable (WCAG 2.4.3), so activation is blocked here instead of via `disabled`
  private get isInert() {
    return this.isDisabled || this.loading
  }

  private get isIconSvg() {
    return this.icon.trim().startsWith('<')
  }

  private handleHostClick = (ev: MouseEvent) => {
    if (this.isInert) {
      ev.preventDefault()
      ev.stopPropagation()
    }
  }

  private handleSlotChange = () => {
    this.hasLabel = !!getSlottedText(this.el).trim()
    this.warnWithoutName()
  }

  private handleFocus = () => {
    this.dsFocus.emit()
  }

  private handleBlur = () => {
    this.dsBlur.emit()
  }

  private handleClick = (ev: MouseEvent) => {
    if (!this.isInert) {
      if (this.elementType === 'submit') {
        this.internals.form?.requestSubmit()
      }
      if (this.elementType === 'reset') {
        this.internals.form?.reset()
      }

      this.dsClick.emit(ev)

      if (hasValue(this.href)) {
        this.dsNavigate.emit(ev)
      }
    }
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const TagType = hasValue(this.href) ? 'a' : 'button'
    // `type` and `disabled` are invalid on anchors; activation is blocked by isInert + aria-disabled
    const attrs =
      TagType === 'button'
        ? { type: this.elementType, disabled: this.isDisabled }
        : { href: this.href, target: this.target, rel: this.rel, download: this.download }

    return (
      <Host onClick={this.handleHostClick}>
        <TagType
          {...attrs}
          {...this.inheritAttributes}
          id="button"
          part="native"
          class={{
            'ds-button': true,
            'ds-brand-button': true,
            [`is-brand-${this.color}`]: true,
            'has-icon-lg': this.size === 'lg',
            'is-disabled': this.isDisabled,
            'is-loading': this.loading,
          }}
          onFocus={this.handleFocus}
          onBlur={this.handleBlur}
          onClick={this.handleClick}
          aria-busy={ariaBooleanToString(this.loading)}
          aria-disabled={ariaBooleanToString(this.isInert)}
          title={this.inheritAttributes['title']}
          aria-label={this.getAriaLabel()}
          aria-expanded={this.ariaExpanded}
          aria-controls={this.a11yControls || this.inheritAttributes['aria-controls']}
          aria-current={this.a11yCurrent || undefined}
          aria-haspopup={this.a11yHaspopup || this.inheritAttributes['aria-haspopup']}
        >
          {this.loading && (
            // aria-hidden keeps the progressbar label out of the name; the live region announces instead
            <ds-spinner aria-hidden="true" part="spinner" />
          )}
          <ds-brand-icon
            hidden={this.loading}
            part="icon"
            disabled={this.isDisabled}
            svg={this.isIconSvg ? this.icon : ''}
            src={this.isIconSvg ? '' : this.icon}
            size={this.size}
            color={this.color}
          />
          <span part="label" class={{ 'is-empty': !this.hasLabel }}>
            <slot onSlotchange={this.handleSlotChange} />
          </span>
        </TagType>
        {/* always in the DOM so the text change is announced; outside the native control to stay out of its name */}
        <span class="live-region" role="status">
          {this.announcement}
        </span>
      </Host>
    )
  }
}
