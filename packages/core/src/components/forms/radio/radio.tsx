import {
  AttrDeserialize,
  AttachInternals,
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
import {
  deserializeBooleanAttribute,
  Logger,
  type LogInstance,
  isSpaceKey,
  inheritAttributes,
  isDescendant,
  waitAfterIdleCallback,
  stopEventBubbling,
  hasValue,
  OneOf,
  Type,
  setFormValue,
  hasDefaultSlotContent,
  resolveColsMd,
  warnDeprecatedColsTablet,
} from '@utils'
import { FOCUS_KEYS } from '../../structure/root/root.focus.util'
import {
  RADIO_GROUP_COLUMNS,
  RADIO_TILE_COLORS,
  RADIO_LABEL_POSITIONS,
  type RadioGroupColumns,
  type RadioTileColor,
  type RadioLabelPosition,
  type RadioFocusDetail,
  type RadioBlurDetail,
  type RadioChangeDetail,
} from './radio.interfaces'
import { DsComponentInterface } from '@global'
import { HTMLStencilElement } from '@stencil/core/internal'

/**
 * Radio renders a radio button form control for selecting one option from a group with optional label and help text.
 *
 * @slot - The radio label content.
 * @slot hint - A `ds-hint` shown alongside the label. In tile layout it is positioned in the top right corner.
 * @part label - The clickable row (a bordered box in tile layout) that holds the control, its label and the hint.
 * @part input - The radio circle, a native `input[type=radio]` that shows a dot when checked.
 * @part slot - The label text: the default slot content, or the `label` prop when the slot is empty.
 * @part hint - The wrapper around the slotted `ds-hint`. It is pinned to the top-right corner in tile layout.
 */
@Component({
  tag: 'ds-radio',
  styleUrl: 'radio.host.scss',
  shadow: true,
  formAssociated: true,
})
export class Radio implements DsComponentInterface {
  inputId = `ds-rb-${radioIds++}`
  private inheritedAttributes: { [k: string]: any } = {}
  private keyboardMode = true
  private nativeInput?: HTMLInputElement

  log!: LogInstance

  @Logger('radio')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement
  @AttachInternals() internals!: ElementInternals

  @State() focused = false
  @State() wasFocused = false
  @State() buttonTabindex?: number
  @State() private fieldsetDisabled = false

  private initialValue = false

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true`, in Angular reactive forms the control will not be set invalid
   */
  @Prop()
  @Type('boolean')
  readonly autoInvalidOff: boolean = false

  /**
   * If `true`, the radio is selected.
   */
  @Prop({ mutable: true, reflect: true })
  @Type('boolean')
  checked: boolean = false

  @Watch('checked')
  protected checkedChanged() {
    this.updateFormValue()
  }

  /**
   * @internal
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly cols: RadioGroupColumns = 1

  /**
   * @internal
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly colsMobile: RadioGroupColumns = 1

  /**
   * @internal
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly colsTablet: RadioGroupColumns = 1

  @Watch('colsTablet')
  colsTabletChanged(value?: number) {
    if (!this.el.closest('ds-radio-group')) warnDeprecatedColsTablet(this.el, 'ds-radio', value)
  }

  /**
   * @internal
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly colsMd?: RadioGroupColumns

  /**
   * @internal
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly colsLg?: RadioGroupColumns

  /**
   * If `true`, the element is not mutable, focusable, or even submitted with the form. The user can neither edit nor focus on the control, nor its form control descendants.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * @internal
   */
  @Prop()
  @Type('boolean')
  readonly groupDisabled: boolean = false

  /**
   * @internal
   */
  @Prop()
  @Type('boolean')
  readonly groupReadonly: boolean = false

  /**
   * If `true` the component gets a invalid style.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly invalid: boolean = false

  /**
   * Label of the radio item.
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * Defines the position of the label, either before or after the radio input. Default is after.
   */
  @Prop()
  @OneOf(RADIO_LABEL_POSITIONS)
  readonly labelPosition: RadioLabelPosition = 'right'

  /**
   * The name of the control, which is submitted with the form data.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly name: string = this.inputId

  /**
   * If `true` the element can not mutated, meaning the user can not edit the control. A readonly radio stays focusable and is still submitted with the form.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly readonly: boolean = false

  /**
   * If `true`, the user must fill in a value before submitting a form. Defaults to `false` on a single `ds-radio`, unlike `ds-radio-group`, where it defaults to `true`.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly required: boolean = false

  @AttrDeserialize('required')
  private deserializeRequired(value: unknown): boolean {
    return deserializeBooleanAttribute(value)
  }

  /**
   * Defines the layout of the input
   */
  @Prop()
  @Type('boolean')
  readonly tile: boolean = false

  /**
   * If `true` and `tile` is set, the radio circle is visually hidden. The tile remains fully clickable and keyboard-accessible.
   */
  @Prop()
  @Type('boolean')
  readonly hideTrigger: boolean = false

  /**
   * Defines the color of the tile radio.
   */
  @Prop()
  @OneOf(RADIO_TILE_COLORS)
  readonly tileColor?: RadioTileColor

  /**
   * A DOMString representing the value of the radio. This is not displayed on the
   * client-side, but on the server this is the value given to the data
   * submitted with the radio's name.
   */
  @Prop({ mutable: true, reflect: true }) value?: any | null

  /**
   * Emitted when the radio loses focus.
   */
  @Event() dsBlur!: EventEmitter<RadioBlurDetail>

  /**
   * Emitted when the value property has changed.
   */
  @Event() dsChange!: EventEmitter<RadioChangeDetail>

  /**
   * Emitted when the radio has focus.
   */
  @Event() dsFocus!: EventEmitter<RadioFocusDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback() {
    if (this.value === undefined) {
      this.value = this.inputId
    }

    if (this.group) {
      this.updateState()
      this.group.addEventListener('dsChange', this.updateState)
    }

    this.el.addEventListener('keydown', this.handleKeydown)
    this.el.addEventListener('touchstart', this.handlePointerDown)
    this.el.addEventListener('mousedown', this.handlePointerDown)
  }

  componentWillLoad() {
    if (!this.el.closest('ds-radio-group')) warnDeprecatedColsTablet(this.el, 'ds-radio', this.colsTablet)
    this.updateFormValue()
    this.inheritedAttributes = inheritAttributes(this.el, ['aria-label', 'tabindex', 'title'])
  }

  disconnectedCallback() {
    if (this.group) {
      this.group.removeEventListener('dsChange', this.updateState)
    }

    this.el.removeEventListener('keydown', this.handleKeydown)
    this.el.removeEventListener('touchstart', this.handlePointerDown)
    this.el.removeEventListener('mousedown', this.handlePointerDown)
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
    if (
      (this.isDisabled || this.isReadonly) &&
      ev.target &&
      (ev.target === this.el || isDescendant(this.el, ev.target as HTMLElement))
    ) {
      stopEventBubbling(ev)
    }
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * Sets the focus on the radio input element.
   */
  @Method()
  async setFocus() {
    await waitAfterIdleCallback()
    this.nativeInput?.focus()
  }

  /**
   * Sets blur on the native `input`. Use this method instead of the global
   * `input.blur()`.
   * @internal
   */
  @Method()
  async setBlur() {
    this.nativeInput?.blur()
  }

  /** @internal */
  @Method()
  async setButtonTabindex(value: number) {
    this.buttonTabindex = value
  }

  /**
   * @internal
   * Options of the tab like label, value etc.
   */
  @Method()
  async updateState() {
    if (this.group) {
      const newChecked = this.group.value === this.value
      if (newChecked !== this.checked) {
        this.checked = newChecked
      }
    }
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handlePointerDown = () => (this.keyboardMode = false)

  private handleKeydown = (ev: any) => {
    if (!isSpaceKey(ev)) {
      this.wasFocused = false
    }
    this.keyboardMode = FOCUS_KEYS.includes(ev.key)
  }

  private handleChange = (ev: Event): void => {
    if (this.isReadonly) {
      // a readonly radio never changes its value
      ev.preventDefault()
      ;(ev.target as HTMLInputElement).checked = this.checked
      return
    }
    this.checked = (ev.target as HTMLInputElement).checked
    this.dsChange.emit(this.checked)
  }

  private handleFocus = (ev: FocusEvent) => {
    if (this.isDisabled) return

    if (this.keyboardMode) {
      this.focused = true
      this.wasFocused = true
    }

    this.dsFocus.emit(ev)
  }

  private handleBlur = (ev: FocusEvent) => {
    if (this.isDisabled) return
    this.focused = false
    this.dsBlur.emit(ev)
  }

  private handleClick = (ev: MouseEvent) => {
    if (this.isDisabled || this.isReadonly) {
      return
    }

    const element = ev.target as HTMLAnchorElement
    if (element.href) {
      return
    }

    // Clicking the hint should open/close its panel without selecting the radio.
    if ((ev.target as HTMLElement).closest?.('[slot="hint"]')) {
      ev.preventDefault()
      return
    }

    if (this.wasFocused) {
      this.focused = true
    }

    // A click on the native input itself already selects it and fires `change`, which
    // `handleChange` handles. Only intervene for clicks on slotted content. `ev.target` is
    // retarget to the host across the shadow boundary, so check the composed path instead.
    if (ev.composedPath()[0] === this.nativeInput) {
      return
    }

    this.toggleChecked(ev)
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private updateFormValue() {
    setFormValue(this.internals, !this.group && this.checked ? (this.value as string) : null)
  }

  private get isDisabled(): boolean {
    return this.disabled || this.fieldsetDisabled || this.groupDisabled
  }

  private get isReadonly(): boolean {
    return this.readonly || this.groupReadonly
  }

  private get group(): HTMLDsRadioGroupElement | null {
    return this.el.closest('ds-radio-group')
  }

  private setChecked = (state: boolean) => {
    this.checked = state
    this.dsChange.emit(this.checked)
  }

  private toggleChecked = (ev: Event) => {
    ev.preventDefault()

    this.setFocus()
    this.checked = true
    this.setChecked(this.checked)
  }

  private hasHint(): boolean {
    return this.el.querySelector('[slot="hint"]') !== null
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const value = typeof this.value === 'boolean' ? JSON.stringify(this.value) : this.value
    const inputAttributes = this.inheritedAttributes
    if (this.buttonTabindex !== undefined) {
      inputAttributes['tabIndex'] = this.buttonTabindex
    }

    return (
      <Host
        class={{
          'is-disabled': this.isDisabled,
          'is-readonly': this.isReadonly && !this.isDisabled,
          'is-invalid': this.invalid,
          'is-checked': this.checked,
          'has-hint': this.hasHint(),
          'is-tile': this.tile,
          [`has-tile-${this.tileColor}`]: this.tile && hasValue(this.tileColor),
          'hide-trigger': this.tile && this.hideTrigger,
          'has-label-left': this.labelPosition === 'left',
          'has-label-top': this.labelPosition === 'top',
          [`has-cols-${this.cols}`]: this.tile && this.cols > 1,
          [`has-cols-${resolveColsMd(this.colsMd, this.colsTablet)}-md`]:
            this.tile && resolveColsMd(this.colsMd, this.colsTablet) > 1,
          [`has-cols-${this.colsLg}-lg`]: this.tile && (this.colsLg ?? 1) > 1,
          [`has-cols-${this.colsMobile}-mobile`]: this.tile && this.colsMobile > 1,
        }}
        onClick={this.handleClick}
      >
        <label id="label" part="label">
          <input
            type="radio"
            part="input"
            id={this.inputId}
            name={this.name}
            value={value}
            tabindex={this.buttonTabindex}
            checked={this.checked}
            disabled={this.isDisabled}
            required={this.required && !this.isReadonly}
            aria-invalid={this.invalid ? 'true' : null}
            onChange={ev => this.handleChange(ev)}
            onFocus={this.handleFocus}
            onBlur={this.handleBlur}
            ref={inputEl => (this.nativeInput = inputEl)}
            {...inputAttributes}
          />
          <div id="slot" part="slot">
            <slot></slot>
            {!hasDefaultSlotContent(this.el) && this.label}
          </div>
          {this.hasHint() && (
            <div id="hint" part="hint">
              <slot name="hint"></slot>
            </div>
          )}
        </label>
      </Host>
    )
  }
}

let radioIds = 0
