import {
  AttrDeserialize,
  AttachInternals,
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Listen,
  Method,
  Prop,
  State,
  Watch,
} from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import isNaN from 'lodash/isNaN'
import {
  deserializeBooleanAttribute,
  inheritAttributes,
  debounceEvent,
  hasValue,
  isValueEmpty,
  Logger,
  type LogInstance,
  OneOf,
  Type,
  watchInvalidTextSlot,
  setFormValue,
} from '@utils'
import { defaultConfig, DsComponentInterface, DsConfigState, DsLanguage, DsRegion, ListenToConfig } from '@global'
import { Field, FieldInterface } from '../input/field.util'
import { INPUT_COLORS, InputColor } from '../input/input.interfaces'
import {
  SLIDER_BRAND_COLORS,
  SliderBrandColor,
  SliderInputDetail,
  SliderChangeDetail,
  SliderBlurDetail,
  SliderFocusDetail,
  SliderClickDetail,
} from './slider.interfaces'
import { clampValue, normalizeValue, resolveInitialValue } from './slider.utils'
import { SliderPickerController } from './slider.picker'
import type { target as NoUiSliderTarget } from 'nouislider'

/**
 * Slider renders a noUiSlider-backed slider with validation and label/description messaging.
 *
 * @slot invalid-text - Overrides the `invalidText` prop with custom markup, shown instead of the description when `invalid` is `true`.
 * @part inner - The field's outer wrapper element.
 * @part label - The field's label element.
 * @part control - The wrapper around the slider.
 * @part slider - The noUiSlider target element: track, filled connect, handle and value tooltip.
 * @part description - The description or invalid-text message element below the control.
 */
@Component({
  tag: 'ds-slider',
  styleUrl: 'slider.host.scss',
  shadow: true,
  formAssociated: true,
})
export class Slider implements DsComponentInterface, FieldInterface {
  private inheritedAttributes: { [k: string]: any } = {}
  private sliderEl: NoUiSliderTarget | undefined
  private picker: SliderPickerController | undefined
  private initialValue: number = NaN

  sliderId = `ds-slider-${SliderIds++}`

  log!: LogInstance
  @Logger('slider')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement
  @AttachInternals() internals!: ElementInternals

  @State() language: DsLanguage = defaultConfig.language
  @State() region: DsRegion = defaultConfig.region
  @State() hasInvalidTextSlotContent = false
  @State() private fieldsetDisabled = false

  private disconnectInvalidTextSlotWatcher?: () => void

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * The value of the slider. Unlike a text input, a slider can never be
   * empty; when unset it defaults to `min`. Internally starts as `NaN` (this
   * codebase's established "empty number" sentinel, see `isValueEmpty`) until
   * `connectedCallback` resolves it — never actually rendered or emitted.
   */
  @Prop({ mutable: true, reflect: true })
  @Type('number')
  value: number = NaN

  @Watch('value', { immediate: true })
  protected valueChanged(newVal: number) {
    // A slider can never be empty (see the `value` prop doc): resolve `null`/`undefined`/`NaN` — e.g. from
    // a framework binding resetting to "no value" (Angular's `FormControl.reset()`, React's `value={null}`,
    // Vue's `v-model` bound to `null`) — onto `min`, the same fallback `connectedCallback` applies to the
    // initial value. Re-assigning `this.value` re-enters this watcher; the second pass is no longer empty,
    // so it terminates there instead of looping.
    if (isValueEmpty(newVal)) {
      this.value = clampValue(this.min, this.min, this.max)
      return
    }
    const resolved = normalizeValue(newVal, this.min, this.max, this.step)
    if (resolved !== newVal) {
      this.value = resolved
      return
    }
    this.picker?.setValue(newVal)
    this.syncFormValue(newVal)
  }

  /**
   * The name of the control, which is submitted with the form data.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly name: string = this.sliderId

  /**
   * The label of the slider, which is displayed above the control.
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * The description of the slider, which is displayed below the control.
   */
  @Prop()
  @Type('string')
  readonly description: string = ''

  /**
   * Defines the color of the slider. The default value is `primary`.
   */
  @Prop()
  @OneOf(INPUT_COLORS)
  readonly color: InputColor = 'primary'

  /**
   * Recolors the connect (the filled progress track) with a brand color instead of the default
   * grey/primary style. Left of the handle uses the darker `-4` shade, right of it the lighter
   * `-2` shade. Empty (default) keeps the current grey/primary look.
   */
  @Prop()
  @OneOf(SLIDER_BRAND_COLORS)
  readonly brandColor?: SliderBrandColor

  /**
   * If `true` the component gets an invalid style.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly invalid: boolean = false

  @Watch('invalid')
  protected invalidChanged() {
    this.picker?.setInvalid(this.invalid || this.hasInvalidTextSlotContent)
  }

  /**
   * The text to display when the slider is in an invalid state.
   */
  @Prop()
  @Type('string')
  readonly invalidText: string = ''

  /**
   * The minimum value of the slider.
   */
  @Prop()
  @Type('number')
  readonly min: number = 0

  /**
   * The maximum value of the slider.
   */
  @Prop()
  @Type('number')
  readonly max: number = 100

  @Watch('min')
  @Watch('max')
  protected minChanged() {
    this.picker?.updateRange(this.min, this.max, this.step)
    this.renormalizeValue()
  }

  /**
   * The granularity the value must adhere to, as a string so `"any"` (free,
   * continuous dragging with no step snapping) can be expressed alongside
   * numeric step sizes.
   */
  @Prop()
  @Type('string')
  readonly step: string = '1'

  @Watch('step')
  protected stepChanged() {
    this.picker?.updateRange(this.min, this.max, this.step)
    this.renormalizeValue()
  }

  private renormalizeValue() {
    if (isNaN(this.value)) return
    const normalized = normalizeValue(this.value, this.min, this.max, this.step)
    if (normalized !== this.value) this.value = normalized
  }

  /**
   * Set the amount of time, in milliseconds, to wait to trigger the `dsChange` event after each keystroke. This also impacts form bindings such as `ngModel` or `v-model`.
   */
  @Prop()
  @Type('number')
  readonly debounce: number = 0

  @Watch('debounce')
  protected debounceChanged() {
    this.dsChange = debounceEvent(this.dsChange, this.debounce)
  }

  /**
   * If `true`, the element is not mutable, focusable, or even submitted with the form. The user can neither edit nor focus on the control, nor its form control descendants.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  @Watch('disabled')
  protected disabledChanged() {
    this.syncDisabledState()
  }

  /**
   * If `true` the element can not be mutated. noUiSlider has no native concept of
   * `readonly`, so this is treated as equivalent to `disabled`.
   */
  @Prop()
  @Type('boolean')
  readonly readonly: boolean = false

  @Watch('readonly')
  protected readonlyChanged() {
    this.syncDisabledState()
  }

  /**
   * If `true`, the user must fill in a value before submitting a form.
   */
  @Prop()
  @Type('boolean')
  readonly required: boolean = true

  @AttrDeserialize('required')
  private deserializeRequired(value: unknown): boolean {
    return deserializeBooleanAttribute(value)
  }

  /**
   * If `true`, disables the automatic `invalid`/`invalidText` behavior that the `@helvetia-design/angular` integration
   * applies when the bound `NgControl` is touched and invalid. Only affects the Angular integration; it is a no-op
   * in other framework integrations.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly autoInvalidOff: boolean = false

  /**
   * Emitted on each keyboard/pointer movement, before the value is committed.
   */
  @Event() dsInput!: EventEmitter<SliderInputDetail>

  /**
   * Emitted when the input has focus.
   */
  @Event() dsFocus!: EventEmitter<SliderFocusDetail>

  /**
   * Emitted when the input loses focus.
   */
  @Event() dsBlur!: EventEmitter<SliderBlurDetail>

  /**
   * Emitted when the input is clicked.
   */
  @Event() dsClick!: EventEmitter<SliderClickDetail>

  /**
   * Emitted when the value is committed (noUiSlider `change`, not `blur` — see
   * ADR-0010/ADR-0007). Fires once per discrete drag/step, independent of focus.
   */
  @Event() dsChange!: EventEmitter<SliderChangeDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback() {
    this.debounceChanged()
    this.value = normalizeValue(resolveInitialValue(this.value, this.min), this.min, this.max, this.step)
    this.initialValue = this.value
    this.syncFormValue(this.value)
    this.disconnectInvalidTextSlotWatcher = watchInvalidTextSlot(this.el, hasContent => {
      this.hasInvalidTextSlotContent = hasContent
      this.picker?.setInvalid(this.invalid || hasContent)
    })

    // Reconnecting after a DOM move: componentDidLoad only runs once, but disconnectedCallback destroyed the picker.
    if (this.sliderEl && !this.picker) this.mountPicker()
  }

  componentWillLoad() {
    this.inheritedAttributes = inheritAttributes(this.el, ['aria-label', 'tabindex', 'title'])
  }

  componentDidLoad() {
    this.mountPicker()
  }

  disconnectedCallback() {
    this.picker?.destroy()
    this.picker = undefined
    this.disconnectInvalidTextSlotWatcher?.()
  }

  formDisabledCallback(disabled: boolean) {
    this.fieldsetDisabled = disabled
    this.syncDisabledState()
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('click', { capture: true, target: 'document' })
  listenToClick(ev: UIEvent) {
    if (this.isInteractionBlocked && ev.target === this.el) {
      ev.preventDefault()
      ev.stopPropagation()
    }
  }

  @Listen('reset', { capture: true, target: 'document' })
  listenToReset(ev: UIEvent) {
    const form = ev.target as HTMLElement
    if (form?.contains(this.el)) {
      this.value = this.initialValue
    }
  }

  /**
   * @internal define config for the component
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.language = state.language
    this.region = state.region
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * Sets focus on `ds-slider`'s slider handle. Use this method instead of the global
   * `element.focus()`.
   */
  @Method()
  async setFocus() {
    this.picker?.focus()
  }

  /**
   * Sets blur on `ds-slider`'s slider handle. Use this method instead of the global
   * `element.blur()`.
   * @internal
   */
  @Method()
  async setBlur() {
    this.picker?.blur()
  }

  /**
   * Returns the noUiSlider handle element used under the hood.
   */
  @Method()
  async getInputElement(): Promise<HTMLElement | undefined> {
    return this.picker?.handleEl
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleFocus = (ev: FocusEvent) => {
    if (!this.isInteractionBlocked) {
      this.dsFocus.emit(ev)
    }
  }

  private handleBlur = (ev: FocusEvent) => {
    if (!this.isInteractionBlocked) {
      this.dsBlur.emit(ev)
    }
  }

  private handleClick = (ev: MouseEvent) => {
    if (!this.isInteractionBlocked) {
      this.dsClick.emit(ev)
    }
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private get isDisabled(): boolean {
    return this.disabled || this.fieldsetDisabled
  }

  private get isInteractionBlocked(): boolean {
    return this.isDisabled || this.readonly
  }

  // Called from `componentDidLoad` on first load, and again from `connectedCallback` when reconnecting after a DOM move.
  private mountPicker() {
    if (!this.sliderEl) return

    this.picker = new SliderPickerController({
      targetEl: this.sliderEl,
      labelId: 'label',
      min: this.min,
      max: this.max,
      step: this.step,
      value: this.value,
      disabled: this.isInteractionBlocked,
      invalid: this.invalid || this.hasInvalidTextSlotContent,
      onInput: value => {
        this.dsInput.emit(value)
      },
      onChange: value => {
        this.setValue(value)
      },
    })

    this.picker.handleEl?.addEventListener('focus', this.handleFocus)
    this.picker.handleEl?.addEventListener('blur', this.handleBlur)
  }

  private setValue(newValue: number) {
    if (this.value === newValue) return
    this.value = newValue
    this.dsChange.emit(this.value)
  }

  private syncFormValue(value: number) {
    setFormValue(this.internals, String(value))
  }

  private syncDisabledState() {
    this.picker?.setDisabled(this.isInteractionBlocked)
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    return (
      <Field
        disabled={this.isInteractionBlocked}
        color={this.color}
        invalid={this.invalid || this.hasInvalidTextSlotContent}
        label={this.label}
        description={this.description}
        invalidText={this.invalidText}
        hasInvalidTextSlot={this.hasInvalidTextSlotContent}
        required={this.required}
        language={this.language}
        cssClasses={{
          'is-brand-yellow': hasValue(this.brandColor) && this.brandColor === 'yellow',
          'is-brand-purple': hasValue(this.brandColor) && this.brandColor === 'purple',
          'is-brand-red': hasValue(this.brandColor) && this.brandColor === 'red',
          'is-brand-green': hasValue(this.brandColor) && this.brandColor === 'green',
        }}
      >
        <div
          id="slider"
          part="slider"
          ref={el => (this.sliderEl = el as NoUiSliderTarget)}
          onClick={this.handleClick}
          {...this.inheritedAttributes}
        />
        {/* Submitted with the form via ElementInternals.setFormValue() — see connectedCallback/setValue. */}
      </Field>
    )
  }
}

let SliderIds = 0
