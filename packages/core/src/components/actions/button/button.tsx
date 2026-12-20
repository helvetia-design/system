import { Component, Element, Event, EventEmitter, h, Host, Listen, Method, Prop, State, Watch } from '@stencil/core'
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
  byTagName,
  directChildren,
  getSlottedText,
  inheritAttributes,
  Logger,
  type LogInstance,
  type Attributes,
  hasValue,
  OneOf,
  Required,
  Type,
} from '@utils'
import {
  BUTTON_COLORS,
  BUTTON_ELEMENT_TYPES,
  BUTTON_SIZES,
  BUTTON_TARGETS,
  type ButtonColor,
  type ButtonElementType,
  type ButtonSize,
  type ButtonTarget,
  ButtonBlurDetail,
  ButtonClickDetail,
  ButtonDidRenderDetail,
  ButtonFocusDetail,
  ButtonNavigateDetail,
} from './button.interfaces'
import { i18nDsSpinner } from '../../indicators/spinner/spinner.i18n'
import { TOOLTIP_PLACEMENTS, type TooltipPlacement } from '../../overlays/tooltip/tooltip.interfaces'
import { alertState, alertStateIcon } from '../../overlays/alert/alert-state'

/**
 * Button provides a clickable element for triggering actions, submitting forms, or navigating — supporting text, icons, or both.
 *
 * @slot - Button label text and/or icon children. Rendered inside a `<span part="label">` wrapper.
 * @part native - The native `<button>` or `<a>` element.
 * @part spinner - The loading spinner shown when `loading` is true.
 * @part icon - The leading icon wrapper.
 * @part label - The text label wrapper (`<span>`).
 * @part description - The visually hidden accessible description (rendered when `a11yDescription` is set).
 * @part icon-right - The trailing icon wrapper.
 * @part icon-hint - The state icon of the `ds-hint` describing the `disabledInteractive` button, in the hint's state color.
 */
@Component({
  tag: 'ds-button',
  styleUrl: 'button.host.scss',
  // delegatesFocus: host.focus() reaches the native control, so overlays can return focus to a ds-button trigger
  shadow: { delegatesFocus: true },
  formAssociated: true,
})
export class Button implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('button')
  createLogger(log: LogInstance) {
    this.log = log
  }

  private inheritAttributes: Attributes = {}
  @AttachInternals() internals!: ElementInternals

  @Element() el!: HTMLStencilElement

  @State() private fieldsetDisabled = false
  @State() language: DsLanguage = defaultConfig.language
  @State() announcement = ''
  @State() hasBadge = false
  // aria-expanded toggles at runtime (menus, accordions), so the host attribute moves to the native button on every change
  @State() private ariaExpanded = ''
  private expandedObserver?: MutationObserver

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * The color to use from your application's color palette.
   */
  @Prop()
  @OneOf(BUTTON_COLORS)
  readonly color: ButtonColor = 'primary'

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

  /**
   * Use instead of `disabled`: the button looks disabled and announces as disabled (`aria-disabled`) but stays focusable and hoverable, so a hint or tooltip can explain why. It does not activate: no `dsClick`, no form submit/reset, no link navigation. The native `click` event still bubbles — listen to `dsClick` for activation. Setting `disabled` as well keeps keyboard and assistive-technology behaviour, but the browser then suppresses mouse, hover and tap events on the host.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabledInteractive: boolean = false

  /**
   * Size of the button.
   */
  @Prop()
  @OneOf(BUTTON_SIZES)
  readonly size?: ButtonSize

  /**
   * Specifies the URL of the page the link goes to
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
   * This attribute instructs browsers to download a URL instead of navigating to
   * it, so the user will be prompted to save it as a local file. If the attribute
   * has a value, it is used as the pre-filled file name in the Save prompt
   * (the user can still change the file name if they want).
   */
  @Prop()
  @Type('string')
  readonly download?: string

  /**
   * If `true` adds a box shadow to improve readability on image background
   * */
  @Prop()
  @Type('boolean')
  readonly shadow: boolean = false

  /**
   * If `true`, the button is a square icon-only button: no label and no horizontal padding; width and height equal the size's minimum height. Give it an accessible name with `a11yLabel` or `a11yTitle`.
   */
  @Prop()
  @Type('boolean')
  readonly square: boolean = false

  /**
   * If `true` the button has a full width
   */
  @Prop()
  @Type('boolean')
  readonly wide: boolean = false

  /**
   * If `true` the button has no padding and a reduced height
   */
  @Prop()
  @Type('boolean')
  readonly flat: boolean = false

  /**
   * If `true` the button is inverted
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * If `true` the label is hidden and a loading spinner is shown instead.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly loading: boolean = false
  @Watch('loading')
  loadingChanged() {
    this.announcement = this.getAnnouncement()
  }

  /**
   * Name of the left button icon
   */
  @Prop()
  @Type('string')
  readonly icon: string = ''

  /**
   * If `true` the icon turns
   */
  @Prop()
  @Type('boolean')
  readonly iconTurn: boolean = false

  /**
   * Name of the right button icon
   */
  @Prop()
  @Type('string')
  readonly iconRight: string = ''

  /**
   * The label of the button will not break
   */
  @Prop()
  @Type('boolean')
  readonly noWrap: boolean = false

  /**
   * The name of the button, which is submitted with the form data together with `value` when this button submits the form.
   * `SubmitEvent.submitter` stays `null` because the native button lives in the shadow root.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly name: string = ''

  /**
   * The value of the button, which is submitted with the form data when this button submits the form and `name` is set.
   * `SubmitEvent.submitter` stays `null` because the native button lives in the shadow root.
   */
  @Prop()
  @Type('string')
  readonly value: string = ''

  /**
   * Id of the element the button controls. Maps to `aria-controls`.
   */
  @Prop({ attribute: 'a11y-controls' })
  @Type('string')
  readonly a11yControls: string = ''

  /**
   * A11y attributes for the native button element. Maps to `aria-current`, e.g. `page` for the current navigation entry.
   */
  @Prop({ attribute: 'a11y-current', mutable: true })
  @Type('string')
  a11yCurrent: string = ''

  /**
   * Tooltip text shown on hover and focus. Also the accessible name when the button has no visible text.
   */
  @Prop({ attribute: 'a11y-title' })
  @Type('string')
  readonly a11yTitle: string = ''

  /**
   * Placement of the tooltip that shows the `a11yTitle` on hover and focus.
   */
  @Prop()
  @OneOf(TOOLTIP_PLACEMENTS)
  readonly tooltipPlacement: TooltipPlacement = 'bottom'

  /**
   * Accessible name of the button. Maps to `aria-label` and replaces the name built from the visible text.
   */
  @Prop({ attribute: 'a11y-label' })
  @Type('string')
  readonly a11yLabel: string = ''

  /**
   * Accessible description of the button, read after its name and state. Set automatically by `ds-hint` in reference mode.
   */
  @Prop({ attribute: 'a11y-description' })
  @Type('string')
  readonly a11yDescription: string = ''

  /**
   * @internal Set by `ds-hint` in reference mode to its color: a `disabledInteractive` button then shows that state's icon after its label. Empty means no hint.
   */
  @Prop()
  readonly hintColor: string = ''

  /**
   * Type of popup the button opens. Maps to `aria-haspopup`.
   */
  @Prop({ attribute: 'a11y-haspopup', mutable: true })
  @Type('string')
  a11yHaspopup: string = ''

  /**
   * Emitted when the button is activated.
   */
  @Event() dsClick!: EventEmitter<ButtonClickDetail>

  /**
   * Emitted when a button with an `href` is activated.
   */
  @Event() dsNavigate!: EventEmitter<ButtonNavigateDetail>

  /**
   * Emitted when the button has focus.
   */
  @Event() dsFocus!: EventEmitter<ButtonFocusDetail>

  /**
   * Emitted when the button loses focus.
   */
  @Event() dsBlur!: EventEmitter<ButtonBlurDetail>

  /**
   * Emitted when the button has been  rendered.
   */
  @Event() dsDidRender!: EventEmitter<ButtonDidRenderDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad() {
    this.hasBadge = this.hasSlottedBadge()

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

    this.takeAriaExpanded()
    // no MutationObserver while rendering on the server
    if (typeof MutationObserver !== 'undefined') {
      this.expandedObserver = new MutationObserver(() => this.takeAriaExpanded())
      this.expandedObserver.observe(this.el, { attributes: true, attributeFilter: ['aria-expanded'] })
    }

    this.announcement = this.getAnnouncement()
    this.warnSquareWithoutName()

    if (this.el.hasAttribute('ds-popup') && !this.a11yHaspopup) {
      this.a11yHaspopup = 'true'
    }
  }

  disconnectedCallback() {
    this.expandedObserver?.disconnect()
  }

  private takeAriaExpanded() {
    const value = this.el.getAttribute('aria-expanded')
    // our own removeAttribute fires the observer again
    if (value === null) return
    this.ariaExpanded = value
    this.el.removeAttribute('aria-expanded')
  }

  componentDidRender() {
    this.dsDidRender.emit()
  }

  formDisabledCallback() {
    // the browser also reports the host's own `disabled` attribute here, so ask the fieldset itself
    // shortcut: a fieldset toggled while the host is already disabled is not seen, until the host's state next changes
    this.fieldsetDisabled = !!this.el.closest('fieldset:disabled')
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('click', { capture: true, target: 'document' })
  listenToClick(ev: UIEvent) {
    if (this.isInert && ev.target && ev.target === this.el) {
      ev.preventDefault()
      if (this.blocksPropagation) ev.stopPropagation()
    }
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
   * Sets focus on the native button or link. Use this method instead of the global `button.focus()`.
   */
  @Method()
  async setFocus(): Promise<void> {
    this.el.shadowRoot?.querySelector<HTMLElement>('#button')?.focus()
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleHostClick = (ev: MouseEvent) => {
    if (this.isInert) {
      ev.preventDefault()
      if (this.blocksPropagation) ev.stopPropagation()
    }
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
        this.submitForm()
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
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private hasSlottedBadge() {
    return directChildren(this.el, byTagName('DS-BADGE')).length > 0
  }

  private get isDisabled() {
    return this.disabled || this.disabledInteractive || this.fieldsetDisabled
  }

  // snapshot of "<accessible name>, <loading text>" taken when loading turns true; separator is language-neutral
  private getAnnouncement() {
    if (!this.loading) return ''
    const text = getSlottedText(this.el).trim()
    const name = (this.getAriaLabel(text) || text).trim()
    const loading = i18nDsSpinner[this.language].loading
    return name ? `${name}, ${loading}` : loading
  }

  // a11yTitle and title only name the button when it has no visible text
  private getAriaLabel(text: string): string | undefined {
    return (
      this.a11yLabel ||
      this.inheritAttributes['aria-label'] ||
      (text ? undefined : this.a11yTitle || this.inheritAttributes['title'])
    )
  }

  // Only carets turn with aria-expanded: a plus would turn into an "×".
  private iconTurns(name: string): boolean {
    return this.iconTurn || (this.ariaExpanded === 'true' && name.startsWith('caret-'))
  }

  // a square button has no text, so without a name it is announced as just "button"
  private warnSquareWithoutName() {
    if (this.square && !this.getAriaLabel(getSlottedText(this.el).trim())) {
      console.warn('[ds-button] The square button has no accessible name. Set `a11yLabel` or `a11yTitle`.')
    }
  }

  private get isIconInverted() {
    return this.inverted
  }

  // loading keeps the native control focusable (WCAG 2.4.3), so activation is blocked here instead of via `disabled`
  private get isInert() {
    return this.isDisabled || this.loading
  }

  // a focusable-disabled button (not inside a disabled fieldset) lets the native click bubble
  private get isDisabledInteractive() {
    return this.disabledInteractive && !this.fieldsetDisabled
  }

  private get blocksPropagation() {
    return this.loading || (this.isDisabled && !this.isDisabledInteractive)
  }

  private submitForm() {
    const form = this.internals.form
    if (!form) return

    const appendSubmitter = (ev: FormDataEvent) => {
      if (this.name) ev.formData.append(this.name, this.value)
    }
    form.addEventListener('formdata', appendSubmitter)
    try {
      form.requestSubmit()
    } finally {
      form.removeEventListener('formdata', appendSubmitter)
    }
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const { elementType, download, href, rel, target, name, value } = this
    const hintState = alertState(this.hintColor)
    const size = this.size || undefined
    const TagType = !hasValue(this.href) ? 'button' : 'a'
    const attrs =
      TagType === 'button'
        ? { type: elementType, name, value }
        : {
            download,
            href,
            rel,
            target,
          }

    const ariaAttributes = {
      // the internal tooltip replaces the native title tooltip when a11yTitle is set
      'title': this.a11yTitle ? undefined : this.inheritAttributes['title'],
      'aria-label': this.getAriaLabel(getSlottedText(this.el).trim()),
      'aria-controls': this.a11yControls || this.inheritAttributes['aria-controls'],
      'aria-current': this.a11yCurrent || undefined,
      'aria-haspopup': this.a11yHaspopup || this.inheritAttributes['aria-haspopup'],
      'aria-expanded': this.ariaExpanded || undefined,
      'aria-describedby': this.a11yDescription ? 'description' : undefined,
    }

    return (
      <Host
        onClick={this.handleHostClick}
        class={{
          'is-wide': this.wide,
          [`is-${this.color || 'primary'}`]: true,
          [`is-${size}`]: hasValue(size),
          [`is-inverted`]: this.inverted,
          [`is-disabled`]: this.isDisabled,
          [`is-disabled-interactive`]: this.isDisabledInteractive,
          [`is-loading`]: this.loading,
          [`is-flat`]: this.flat,
          [`is-square`]: this.square,
          [`has-shadow`]: this.shadow,
          [`has-no-wrap`]: this.noWrap,
          [`has-badge`]: this.hasBadge,
        }}
      >
        <TagType
          {...attrs}
          {...this.inheritAttributes}
          type={this.elementType}
          id="button"
          part="native"
          disabled={(this.disabled && !this.disabledInteractive) || this.fieldsetDisabled}
          onFocus={this.handleFocus}
          onBlur={this.handleBlur}
          onClick={this.handleClick}
          aria-busy={ariaBooleanToString(!!this.loading)}
          aria-disabled={ariaBooleanToString(this.isInert)}
          {...ariaAttributes}
        >
          {this.loading ? (
            // aria-hidden keeps the progressbar label out of the button's accessible name; the live region announces instead
            <ds-spinner aria-hidden="true" part="spinner" size="sm" />
          ) : (
            ''
          )}
          {hasValue(this.icon) ? (
            <ds-icon
              style={this.loading ? { display: 'none' } : undefined}
              part="icon"
              name={this.icon}
              size={size}
              turn={this.iconTurns(this.icon)}
              inverted={this.isIconInverted}
            />
          ) : (
            ''
          )}
          <span part="label">
            <slot onSlotchange={() => (this.hasBadge = this.hasSlottedBadge())} />
          </span>
          {hasValue(this.iconRight) && !this.square ? (
            <ds-icon
              style={this.loading ? { display: 'none' } : undefined}
              part="icon-right"
              name={this.iconRight}
              size={size}
              turn={this.iconTurns(this.iconRight)}
              inverted={this.isIconInverted}
            />
          ) : (
            ''
          )}
          {/* cue that the disabled button explains itself; decorative, the whole button is the hint trigger */}
          {hintState && this.isDisabledInteractive && !this.square && !hasValue(this.iconRight) ? (
            <ds-icon
              part="icon-hint"
              class="icon-right"
              name={alertStateIcon(hintState)}
              size={size}
              style={{ '--icon-color': `var(--ds-hint-${hintState}-trigger-color-icon-base)` }}
              aria-hidden="true"
            />
          ) : (
            ''
          )}
        </TagType>
        {/* same-root ID reference, so the description reaches the inner native control in every browser */}
        {this.a11yDescription && (
          <span id="description" part="description">
            {this.a11yDescription}
          </span>
        )}
        {/* always in the DOM so the text change is announced; outside the native control to stay out of its name */}
        <span class="live-region" aria-live="polite" aria-atomic="true">
          {this.announcement}
        </span>
        {hasValue(this.a11yTitle) ? (
          <ds-tooltip reference="button" placement={this.tooltipPlacement}>
            {this.a11yTitle}
          </ds-tooltip>
        ) : (
          ''
        )}
      </Host>
    )
  }
}
