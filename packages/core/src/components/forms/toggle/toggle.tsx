import {
  AttrDeserialize,
  AttachInternals,
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core'
import {
  deserializeBooleanAttribute,
  Logger,
  type LogInstance,
  inheritAttributes,
  type Attributes,
  OneOf,
  setFormValue,
  setFormValidity,
  Type,
  watchInvalidTextSlot,
  hasDefaultSlotContent,
  isDescendant,
  stopEventBubbling,
} from '@utils'
import { Field } from '../input/field.util'
import { DsComponentInterface, defaultConfig } from '@global'
import {
  ToggleLabelPosition,
  TOGGLE_LABEL_POSITIONS,
  ToggleFocusDetail,
  ToggleBlurDetail,
  ToggleChangeDetail,
} from './toggle.interfaces'
import { HTMLStencilElement } from '@stencil/core/internal'

/**
 * Toggle renders a switch-like form control for toggling between on/off states.
 *
 * @slot - The toggle label content.
 * @slot invalid-text - Overrides the `invalidText` prop with custom markup.
 * @part inner - The outer wrapper element rendered by the field.
 * @part control - The container around the label and the input.
 * @part label - The label element wrapping the toggle.
 * @part input - The native HTML checkbox input element.
 * @part slot - The content slot wrapper.
 * @part description - The invalid text element, rendered when the toggle is invalid (`invalid` or `invalid-text` slot content) or `invalidText` is set.
 */
@Component({
  tag: 'ds-toggle',
  styleUrl: 'toggle.host.scss',
  shadow: true,
  formAssociated: true,
})
export class Toggle implements DsComponentInterface {
  inputId = `ds-tg-${toggleIds++}`
  private inheritAttributes: Attributes = {}
  private initialValue = false
  private disconnectInvalidTextSlotWatcher?: () => void
  private nativeInput?: HTMLInputElement

  log!: LogInstance
  @Logger('toggle')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement
  @AttachInternals() internals!: ElementInternals

  @State() hasInvalidTextSlotContent = false
  @State() private fieldsetDisabled = false

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true`, disables the automatic `invalid`/`invalidText` behavior that the `@helvetia-design/angular` integration
   * applies when the bound `NgControl` is touched and invalid. Only affects the Angular integration; it is a no-op
   * in other framework integrations.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly autoInvalidOff: boolean = false

  /**
   * If `true`, the toggle is selected.
   */
  @Prop({ mutable: true, reflect: true })
  @Type('boolean')
  checked: boolean = false

  @Watch('checked')
  protected checkedChanged() {
    this.updateFormValue()
  }

  /**
   * If `true`, the toggle is dense and has less size.
   */
  @Prop()
  @Type('boolean')
  readonly dense: boolean = false

  /**
   * If `true`, the element is not mutable, focusable, or even submitted with the form. The user can neither edit nor focus on the control, nor its form control descendants.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * If `true` the component gets a invalid style.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly invalid: boolean = false

  /**
   * The text to display when the toggle is in an invalid state.
   */
  @Prop()
  @Type('string')
  readonly invalidText: string = ''

  /**
   * Label of the toggle item.
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * Defines the position of the label, either before or after the toggle input. Default is after.
   */
  @Prop()
  @OneOf(TOGGLE_LABEL_POSITIONS)
  readonly labelPosition: ToggleLabelPosition = 'right'

  /**
   * The name of the control, which is submitted with the form data.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly name: string = this.inputId

  /**
   * If `true` the element can not mutated, meaning the user can not edit the control. A readonly toggle stays focusable and is still submitted with the form.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly readonly: boolean = false

  /**
   * If `true`, the user must fill in a value before submitting a form.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly required: boolean = false

  @AttrDeserialize('required')
  private deserializeRequired(value: unknown): boolean {
    return deserializeBooleanAttribute(value)
  }

  /**
   * A DOMString representing the value of the toggle. This is not displayed on the
   * client-side, but on the server this is the value given to the data
   * submitted with the toggle's name.
   */
  @Prop()
  @Type(['string', 'number'])
  readonly value: string | number = 'on'

  @Watch('value')
  protected valueChanged() {
    this.updateFormValue()
  }

  /**
   * Emitted when the toggle loses focus.
   */
  @Event() dsBlur!: EventEmitter<ToggleBlurDetail>

  /**
   * Emitted when the value property has changed.
   */
  @Event() dsChange!: EventEmitter<ToggleChangeDetail>

  /**
   * Emitted when the toggle has focus.
   */
  @Event() dsFocus!: EventEmitter<ToggleFocusDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback(): void {
    this.initialValue = this.checked
    this.updateFormValue()
    this.disconnectInvalidTextSlotWatcher = watchInvalidTextSlot(this.el, hasContent => {
      this.hasInvalidTextSlotContent = hasContent
    })
  }

  disconnectedCallback(): void {
    this.disconnectInvalidTextSlotWatcher?.()
  }

  componentWillLoad() {
    this.updateFormValue()
    this.inheritAttributes = inheritAttributes(this.el, ['aria-label', 'tabindex', 'title'])
  }

  componentDidRender() {
    setFormValidity(this.internals, {
      required: this.required,
      disabled: this.isDisabled,
      readonly: this.readonly,
      empty: !this.checked,
      anchor: this.nativeInput,
    })
  }

  formDisabledCallback(disabled: boolean) {
    this.fieldsetDisabled = disabled
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('reset', { capture: true, target: 'document' })
  listenToReset(ev: UIEvent) {
    const formElement = ev.target as HTMLElement
    if (formElement?.contains(this.el)) {
      this.checked = this.initialValue
    }
  }

  @Listen('click', { capture: true, target: 'document' })
  listenToClick(ev: UIEvent) {
    if (this.readonly && ev.target && (ev.target === this.el || isDescendant(this.el, ev.target as HTMLElement))) {
      stopEventBubbling(ev)
    }
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleBlur = (ev: FocusEvent) => {
    if (this.isDisabled) return
    this.dsBlur.emit(ev)
  }

  private handleChange = (ev: Event): void => {
    if (this.readonly) {
      ;(ev.target as HTMLInputElement).checked = this.checked
      return
    }
    this.checked = (ev.target as HTMLInputElement).checked
    this.dsChange.emit(this.checked)
  }

  private handleFocus = (ev: FocusEvent) => {
    if (this.isDisabled) return
    this.dsFocus.emit(ev)
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private get isDisabled(): boolean {
    return this.disabled || this.fieldsetDisabled
  }

  private updateFormValue() {
    setFormValue(this.internals, this.checked ? String(this.value ?? 'on') : null)
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isInvalid = this.invalid || this.hasInvalidTextSlotContent

    return (
      <Field
        role="field"
        disabled={this.isDisabled}
        color="primary"
        invalid={isInvalid}
        label=""
        description=""
        invalidText={this.invalidText}
        hasInvalidTextSlot={this.hasInvalidTextSlotContent}
        required={this.required}
        language={defaultConfig.language}
        cssClasses={{
          'is-disabled': this.isDisabled,
          'is-readonly': this.readonly && !this.isDisabled,
          'is-invalid': isInvalid,
          'is-checked': this.checked,
          'is-dense': this.dense,
          'has-label-left': this.labelPosition === 'left',
          'has-label-top': this.labelPosition === 'top',
        }}
      >
        <label id="label" part="label">
          <input
            type="checkbox"
            role="switch"
            part="input"
            ref={el => (this.nativeInput = el)}
            id={this.inputId}
            name={this.name}
            value={this.value}
            checked={this.checked}
            disabled={this.isDisabled}
            required={this.required && !this.readonly}
            aria-readonly={this.readonly ? 'true' : undefined}
            aria-describedby={isInvalid ? 'description' : undefined}
            aria-invalid={isInvalid ? 'true' : 'false'}
            onChange={ev => this.handleChange(ev)}
            onFocus={this.handleFocus}
            onBlur={this.handleBlur}
            {...this.inheritAttributes}
          />
          <div id="slot" part="slot">
            <slot></slot>
            {!hasDefaultSlotContent(this.el) && this.label}
          </div>
        </label>
      </Field>
    )
  }
}

let toggleIds = 0
