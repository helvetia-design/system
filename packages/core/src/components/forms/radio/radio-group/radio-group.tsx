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
import {
  deserializeBooleanAttribute,
  Logger,
  type LogInstance,
  stopEventBubbling,
  hasTagName,
  isDescendant,
  isOutside,
  OneOf,
  Type,
  watchInvalidTextSlot,
  setFormValue,
  warnDeprecatedColsTablet,
  setFormValidity,
  isEmptyValue,
  shallowReady,
  isSlottedInteractiveClick,
} from '@utils'
import { Field, FieldInterface } from '../../input/field.util'
import { DsComponentInterface, defaultConfig, DsConfigState, DsLanguage, DsRegion, ListenToConfig } from '@global'
import { INPUT_COLORS, InputColor } from '../../input/input.interfaces'
import {
  RADIO_LABEL_POSITIONS,
  RADIO_TILE_COLORS,
  RADIO_GROUP_COLUMNS,
  RadioLabelPosition,
  RadioTileColor,
  RadioGroupColumns,
  RadioGroupBlurDetail,
  RadioGroupFocusDetail,
  RadioGroupChangeDetail,
} from '../radio.interfaces'
import { HTMLStencilElement } from '@stencil/core/internal'

/**
 * Radio Group groups multiple radio inputs so only one option can be selected at a time within a form field.
 *
 * @slot - The radio items to display inside the group.
 * @slot invalid-text - Overrides the `invalidText` prop with custom markup, shown instead of the description when `invalid` is `true`.
 * @slot label - Overrides the `label` prop with custom markup for the group legend.
 * @slot description - Overrides the `description` prop with custom markup.
 * @slot start - Not supported in a radio group.
 * @slot end - Not supported in a radio group.
 * @part inner - The fieldset that groups the legend, the radios and the description.
 * @part label - The group legend.
 * @part control - The container that lays out the radios.
 * @part description - The description, or the invalid text with an alert icon when invalid.
 * @part start - Not supported in a radio group.
 * @part end - Not supported in a radio group.
 */
@Component({
  tag: 'ds-radio-group',
  styleUrl: 'radio-group.host.scss',
  shadow: true,
  formAssociated: true,
})
export class RadioGroup implements DsComponentInterface, FieldInterface {
  log!: LogInstance

  @Logger('radio-group')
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

  inputId = `ds-rg-${radioGroupIds++}`
  private initialValue?: any | null

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true`, the radios can be deselected.
   */
  @Prop()
  @Type('boolean')
  readonly allowEmptySelection: boolean = false

  /**
   * If `true`, disables the automatic `invalid`/`invalidText` behavior that the `@helvetia-design/angular` integration
   * applies when the bound `NgControl` is touched and invalid. Only affects the Angular integration; it is a no-op
   * in other framework integrations.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly autoInvalidOff: boolean = false

  /**
   * Defines the color of the input. The default value is `primary`. `success` and `warning` have no visual effect on the radio group; `danger` looks the same as `invalid`.
   */
  @Prop()
  @OneOf(INPUT_COLORS)
  readonly color: InputColor = 'primary'

  /**
   * Defines the column size like the grid.
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly cols: RadioGroupColumns = 1

  /**
   * Defines the column size for mobile and bigger like the grid.
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly colsMobile: RadioGroupColumns = 1

  /**
   * Defines the column size for tablet and bigger like the grid.
   * @deprecated Use `colsMd`. Removed in next major. When both are set, `colsMd` wins.
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly colsTablet: RadioGroupColumns = 1

  @Watch('colsTablet')
  colsTabletChanged(value?: number) {
    warnDeprecatedColsTablet(this.el, 'ds-radio-group', value)
  }

  /**
   * Defines the column size from the `md` breakpoint and bigger like the grid.
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly colsMd?: RadioGroupColumns

  /**
   * Defines the column size from the `lg` breakpoint and bigger like the grid.
   */
  @Prop()
  @OneOf(RADIO_GROUP_COLUMNS)
  readonly colsLg?: RadioGroupColumns

  /**
   * The description of the input, which is displayed below the input field.
   */
  @Prop()
  @Type('string')
  readonly description: string = ''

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
   * The text to display when the input is in an invalid state.
   */
  @Prop()
  @Type('string')
  readonly invalidText: string = ''

  /**
   * The label of the input, which is displayed above the input field.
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
   * Shows a loading indicator at the end of the group.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly loading: boolean = false

  /**
   * The name of the radios in the group. Child radios will inherit the name.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly name: string = this.inputId

  /**
   * If `true` the element can not mutated, meaning the user can not edit the control. The radios stay focusable with the arrow keys, the group is announced as read-only and its value is still submitted with the form.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly readonly: boolean = false

  /**
   * If `true`, the user must fill in a value before submitting a form. Defaults to `true` on `ds-radio-group`, unlike a single `ds-radio`, where it defaults to `false`.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly required: boolean = true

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
   * If `true` and `tile` is set, the radio circle is visually hidden on every radio in the group.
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
   * The value of the radio group.
   */
  @Prop({ mutable: true, reflect: true }) value?: any | null
  @Watch('value')
  valueChanged() {
    this.updateFormValue()
    this.handleValueChange()
  }

  /**
   * Displays the radios vertically.
   */
  @Prop()
  @Type('boolean')
  readonly vertical: boolean = false

  /**
   * Emitted when the input loses focus.
   */
  @Event() dsBlur!: EventEmitter<RadioGroupBlurDetail>

  /**
   * Emitted when the input value has changed.
   */
  @Event() dsChange!: EventEmitter<RadioGroupChangeDetail>

  /**
   * Emitted when the input has focus.
   */
  @Event() dsFocus!: EventEmitter<RadioGroupFocusDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback() {
    this.initialValue = this.value
    this.updateFormValue()
    this.disconnectInvalidTextSlotWatcher = watchInvalidTextSlot(this.el, hasContent => {
      this.hasInvalidTextSlotContent = hasContent
    })
    this.passDownAttributes()
  }

  disconnectedCallback() {
    this.disconnectInvalidTextSlotWatcher?.()
  }

  componentWillLoad() {
    warnDeprecatedColsTablet(this.el, 'ds-radio-group', this.colsTablet)
    this.handleValueChange()
  }

  componentWillUpdate() {
    this.passDownAttributes()
  }

  componentDidLoad() {
    this.handleSlotChange()
  }

  componentDidRender() {
    this.updateValidity()
  }

  formDisabledCallback(disabled: boolean) {
    this.fieldsetDisabled = disabled
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('dsChange', { capture: true, target: 'document' })
  listenToDsChange(ev: UIEvent) {
    const target = ev.target as HTMLElement
    if (isDescendant(this.el, target) && hasTagName(target, 'ds-radio')) {
      stopEventBubbling(ev)
    }
  }

  @Listen('dsFocus', { capture: true, target: 'document' })
  listenToDsFocus(ev: CustomEvent<FocusEvent>) {
    const { target } = ev
    if (target && isDescendant(this.el, target) && hasTagName(target, 'ds-radio')) {
      stopEventBubbling(ev)
    }
  }

  @Listen('dsBlur', { capture: true, target: 'document' })
  listenToDsBlur(ev: CustomEvent<FocusEvent>) {
    const { target } = ev
    if (target && isDescendant(this.el, target) && hasTagName(target, 'ds-radio')) {
      stopEventBubbling(ev)
    }
  }

  /**
   * The individual `ds-radio`s' own `dsBlur` never bubbles out of the group (see `listenToDsBlur` above), so
   * the group emits its own `dsBlur` here instead — but only once focus actually leaves the group entirely,
   * not when it moves between sibling radios (e.g. arrow-key navigation). `focusout` is composed, so this
   * listener (attached to the host by default) still receives it across each radio's shadow boundary, and
   * the platform retargets `relatedTarget` the same way it retargets `target` — so a related target that's
   * still a descendant radio resolves to that `ds-radio` element, not its internal `<input>`.
   */
  @Listen('focusout')
  listenToFocusOut(ev: FocusEvent) {
    if (isOutside(this.el, ev.relatedTarget)) {
      this.dsBlur.emit(ev)
    }
  }

  @Listen('focusin')
  listenToFocusIn(ev: FocusEvent) {
    if (isOutside(this.el, ev.relatedTarget)) {
      this.dsFocus.emit(ev)
    }
  }

  @Listen('reset', { capture: true, target: 'document' })
  listenToReset(ev: UIEvent) {
    const formElement = ev.target as HTMLElement
    if (formElement?.contains(this.el)) {
      this.value = this.initialValue
    }
  }

  @Listen('keydown', { target: 'document' })
  listenToKeydown(ev: any) {
    if (ev.target && !this.el.contains(ev.target)) {
      return
    }

    // Get all radios inside of the radio group and then
    // filter out disabled radios since we need to skip those. Readonly radios stay focusable.
    const radios = this.getRadios().filter(radio => !isRadioDisabled(radio))
    const targetRadio = ev.target.closest('ds-radio')

    // Slotted content such as a hint trigger keeps its own keyboard behavior
    const isNativeRadioInput = (ev.composedPath()[0] as HTMLInputElement | undefined)?.type === 'radio'

    // Only move the radio if the current focus is in the radio group
    if (targetRadio && isNativeRadioInput && radios.includes(targetRadio)) {
      const index = radios.findIndex(radio => radio === targetRadio)
      const current = radios[index]

      let next

      // If hitting arrow down or arrow right, move to the next radio
      // If we're on the last radio, move to the first radio
      if (['ArrowDown', 'ArrowRight'].includes(ev.code)) {
        next = index === radios.length - 1 ? radios[0] : radios[index + 1]
      }

      // If hitting arrow up or arrow left, move to the previous radio
      // If we're on the first radio, move to the last radio
      if (['ArrowUp', 'ArrowLeft'].includes(ev.code)) {
        next = index === 0 ? radios[radios.length - 1] : radios[index - 1]
      }

      if (next && radios.includes(next)) {
        // Prevent the page from scrolling
        ev.preventDefault()
        next.setFocus()

        if (!this.readonly && !isRadioReadonly(next)) {
          this.commitValue(next.value)
        }
      }

      // Select the focused radio on space, or deselect it if it is already selected and empty selection is allowed
      if (['Space'].includes(ev.code)) {
        // Prevent browsers from jumping to the bottom of the screen
        ev.preventDefault()

        if (!this.readonly && !isRadioReadonly(current)) {
          this.commitValue(this.nextValueOnSelect(current.value))
        }
      }
    }
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /** @internal */
  @Method()
  async setValue(value: number | string | boolean) {
    this.value = value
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
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleValueChange = async () => {
    this.setRadioTabindex(this.value)
    this.setRadioChecked()
  }

  private handleSlotChange = async () => {
    this.passDownAttributes()
    this.handleValueChange()
    await Promise.all(this.getRadios().map(radio => shallowReady(radio)))
    this.updateValidity()
  }

  private handleClick = (ev: Event) => {
    const target = ev.target as HTMLElement
    if (isSlottedInteractiveClick(ev, this.el)) {
      return
    }

    ev.preventDefault()

    if (target.closest?.('[slot="hint"]')) {
      return
    }

    const selectedRadio = ev.target && (ev.target as HTMLElement).closest('ds-radio')
    if (selectedRadio && !isRadioDisabled(selectedRadio) && !isRadioReadonly(selectedRadio)) {
      this.commitValue(this.nextValueOnSelect(selectedRadio.value))
    }
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private updateValidity() {
    const firstEnabled = this.getRadios().find(radio => !isRadioDisabled(radio))
    setFormValidity(this.internals, {
      required: this.required && !!firstEnabled,
      disabled: this.isDisabled,
      readonly: this.readonly,
      empty: isEmptyValue(this.value),
      anchor: firstEnabled?.shadowRoot?.querySelector('input') ?? undefined,
    })
  }

  private updateFormValue() {
    setFormValue(this.internals, this.value ?? null)
  }

  private nextValueOnSelect(candidate: unknown): unknown {
    return this.allowEmptySelection && this.value === candidate ? undefined : candidate
  }

  private commitValue(next: unknown) {
    this.value = next
    this.dsChange.emit(this.value)
  }

  private passDownAttributes() {
    const isInvalid = this.invalid || this.hasInvalidTextSlotContent
    this.getRadios().forEach(radio => {
      radio.groupDisabled = this.isDisabled
      radio.groupReadonly = this.readonly
      radio.invalid = isInvalid
      radio.labelPosition = this.labelPosition
      radio.tile = this.tile
      radio.hideTrigger = this.hideTrigger
      radio.tileColor = (radio.getAttribute('tile-color') as RadioTileColor) ?? this.tileColor
      radio.cols = this.cols
      radio.colsTablet = this.colsTablet
      radio.colsMd = this.colsMd
      radio.colsLg = this.colsLg
      radio.colsMobile = this.colsMobile
    })
  }

  private setRadioChecked() {
    this.getRadios().forEach((radio: HTMLDsRadioElement) => {
      if (radio.updateState) {
        radio.updateState()
      }
    })
  }

  private setRadioTabindex(value: any) {
    const radios = this.getRadios()

    // Get the first radio that is not disabled and the checked one
    const first = radios.find(radio => !isRadioDisabled(radio))
    const checked = radios.find(radio => radio.value === value && !isRadioDisabled(radio))

    if (!first && !checked) {
      return
    }

    // If an enabled checked radio exists, set it to be the focusable radio
    // otherwise we default to focus the first radio
    const focusable = checked || first

    for (const radio of radios) {
      const tabindex = radio === focusable ? 0 : -1
      radio.setButtonTabindex(tabindex)
    }
  }

  private get isDisabled(): boolean {
    return this.disabled || this.fieldsetDisabled
  }

  private getRadios(): HTMLDsRadioElement[] {
    return Array.from(this.el.querySelectorAll('ds-radio'))
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    return (
      <Field
        role="fieldset"
        radiogroupReadonly={this.readonly}
        disabled={this.isDisabled}
        color={this.color}
        invalid={this.invalid || this.hasInvalidTextSlotContent}
        loading={this.loading}
        label={this.label}
        description={this.description}
        invalidText={this.invalidText}
        hasInvalidTextSlot={this.hasInvalidTextSlotContent}
        required={this.required}
        language={this.language}
        cssClasses={{
          'is-vertical': this.vertical,
          'is-tile': this.tile,
        }}
        onClick={this.handleClick}
      >
        <slot onSlotchange={this.handleSlotChange}></slot>
      </Field>
    )
  }
}

const isRadioDisabled = (radio: HTMLDsRadioElement): boolean => radio.disabled || radio.groupDisabled

const isRadioReadonly = (radio: HTMLDsRadioElement): boolean => radio.readonly || radio.groupReadonly

let radioGroupIds = 0
