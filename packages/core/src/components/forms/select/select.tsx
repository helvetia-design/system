import {
  AttrDeserialize,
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
import { DsComponentInterface } from '@global'
import {
  deserializeBooleanAttribute,
  DsBreakpointObserver,
  DsBreakpoints,
  inheritAttributes,
  ListenToBreakpoints,
  Logger,
  type LogInstance,
  OneOf,
  Type,
  stopEventBubbling,
  raf,
  watchInvalidTextSlot,
  setFormValue,
  setFormValidity,
  isEmptyValue,
} from '@utils'
import { AttachInternals, HTMLStencilElement } from '@stencil/core/internal'
import { defaultConfig, DsConfigState, DsLanguage, DsRegion, ListenToConfig } from '@global'
import { Field, FieldInterface } from '../input/field.util'
import { INPUT_COLORS, InputColor } from '../input/input.interfaces'
import {
  SelectOption,
  SelectOptionGroup,
  SelectChangeDetail,
  SelectFocusDetail,
  SelectBlurDetail,
  SelectClickDetail,
} from './select.interfaces'
import { SelectPickerController, buildSlimData } from './select.picker'
import type { Option } from 'slim-select/dist/store'

/**
 * Select renders an accessible single- or multi-select dropdown backed by Slim Select,
 * with full form association and the standard DS field wrapper (label, description, validation).
 *
 * @slot - Optional ds-select-option / ds-select-optgroup elements, as an HTML-only alternative
 * to the options / optionGroups props. Ignored whenever options or optionGroups is non-empty.
 * @slot invalid-text - Overrides the `invalidText` prop with custom markup, shown instead of the description when `invalid` is `true`.
 * @part inner - The inner wrapper element containing label, control, and description.
 * @part label - The label element.
 * @part control - The control container wrapping the slim-select trigger.
 * @part description - The description / validation message element.
 */
@Component({
  tag: 'ds-select',
  styleUrl: 'select.host.scss',
  shadow: true,
  formAssociated: true,
})
export class DsSelect implements DsComponentInterface, FieldInterface, DsBreakpointObserver {
  private inheritedAttributes: { [k: string]: any } = {}
  private selectEl: HTMLSelectElement | undefined
  private popupEl: HTMLDivElement | undefined
  private drawerEl: HTMLDsDrawerElement | undefined
  private refocusTriggerAfterSwap = false
  // The popup node the current picker was built on: it is replaced when the options move into the touch drawer.
  private pickerPopupEl: HTMLDivElement | undefined
  private picker: SelectPickerController | undefined
  private initialValue: string | string[] | null = null

  selectId = `ds-select-${SelectIds++}`

  log!: LogInstance
  @Logger('select')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  private focused = false
  // Touch viewports (< 1024 px) open the options in a bottom ds-drawer instead of under the field (ADR 0041).
  @State() isBelowLg = false
  @State() language: DsLanguage = defaultConfig.language
  @State() region: DsRegion = defaultConfig.region
  @State() slottedOptions: SelectOption[] = []
  @State() hasInvalidTextSlotContent = false

  private disconnectInvalidTextSlotWatcher?: () => void
  @State() slottedOptionGroups: SelectOptionGroup[] = []
  @State() private fieldsetDisabled = false

  @AttachInternals() internals!: ElementInternals

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * The current value of the select.
   * In single mode: `string | null`.
   * In multiple mode: `string[]` (array of selected values). As an HTML attribute, multiple
   * values can also be passed as a comma-separated string, e.g. `value="it,ch"`.
   */
  @Prop({ mutable: true })
  value: string | string[] | null = null

  @Watch('value')
  protected valueChanged(newVal: string | string[] | null) {
    const normalized = this.normalizeValue(newVal)
    if (normalized !== newVal) {
      this.value = normalized
      return
    }
    this.syncFormValue(normalized)
    if (!this.picker) return
    this.picker.setSelected(normalized ?? [])
  }

  /**
   * The name of the control, which is submitted with the form data.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly name: string = this.selectId

  /**
   * The label displayed above the select field.
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * The description displayed below the select field.
   */
  @Prop()
  @Type('string')
  readonly description: string = ''

  /**
   * Defines the color state of the select field.
   */
  @Prop()
  @OneOf(INPUT_COLORS)
  readonly color: InputColor = 'primary'

  /**
   * If `true`, the component renders in an invalid state.
   */
  @Prop()
  @Type('boolean')
  readonly invalid: boolean = false

  /**
   * Validation message shown when `invalid` is true.
   */
  @Prop()
  @Type('string')
  readonly invalidText: string = ''

  /**
   * If `true`, the user must select a value before submitting the form.
   */
  @Prop()
  @Type('boolean')
  readonly required: boolean = true

  @AttrDeserialize('required')
  private deserializeRequired(value: unknown): boolean {
    return deserializeBooleanAttribute(value)
  }

  /**
   * If `true`, the select is non-interactive and excluded from form submission.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  @Watch('disabled')
  protected disabledChanged() {
    this.syncDisabledState()
  }

  /**
   * If `true`, the value cannot be changed by the user.
   */
  @Prop()
  @Type('boolean')
  readonly readonly: boolean = false

  @Watch('readonly')
  protected readonlyChanged() {
    this.syncDisabledState()
  }

  /**
   * If `true`, the user can select multiple options.
   * The `value` prop and `dsChange` event will carry a `string[]` instead of `string | null`.
   */
  @Prop()
  @Type('boolean')
  readonly multiple: boolean = false

  /**
   * If `true`, a search input is shown inside the dropdown to filter options.
   */
  @Prop()
  @Type('boolean')
  readonly searchable: boolean = false

  /**
   * If `true`, a clear button is shown inside the trigger that resets the value to `null` (single mode only).
   */
  @Prop()
  @Type('boolean')
  readonly clearable: boolean = false

  /**
   * Placeholder text shown when no option is selected.
   */
  @Prop()
  @Type('string')
  readonly placeholder: string = ''

  /**
   * The list of selectable options (flat).
   * Use `optionGroups` when options should be grouped under a label.
   * If both are set, `optionGroups` takes precedence.
   */
  @Prop()
  readonly options: SelectOption[] = []

  @Watch('options')
  protected optionsChanged() {
    this.refreshSlimData()
  }

  /**
   * The list of option groups. Each group has a `label` and an `options` array.
   * When set, `options` is ignored.
   */
  @Prop()
  readonly optionGroups: SelectOptionGroup[] = []

  @Watch('optionGroups')
  protected optionGroupsChanged() {
    this.refreshSlimData()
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
   * Emitted when the selected value changes.
   * Single mode: `string | null`. Multiple mode: `string[]`.
   */
  @Event() dsChange!: EventEmitter<SelectChangeDetail>

  /**
   * Emitted when the control receives focus.
   */
  @Event() dsFocus!: EventEmitter<SelectFocusDetail>

  /**
   * Emitted when the control loses focus.
   */
  @Event() dsBlur!: EventEmitter<SelectBlurDetail>

  /**
   * Emitted when the host element is clicked.
   */
  @Event() dsClick!: EventEmitter<SelectClickDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback() {
    this.value = this.normalizeValue(this.value)
    this.initialValue = this.value
    this.syncFormValue(this.value)
    this.disconnectInvalidTextSlotWatcher = watchInvalidTextSlot(this.el, hasContent => {
      this.hasInvalidTextSlotContent = hasContent
    })

    // Reconnecting after being moved in the DOM (e.g. a keyed list reorder): componentDidLoad
    // only ever runs once, but disconnectedCallback destroyed the picker. The shadow DOM — and
    // its refs — survives the move, so just rebuild the picker against the same nodes.
    if (this.selectEl && !this.picker) this.mountPicker()
  }

  componentWillLoad() {
    this.inheritedAttributes = inheritAttributes(this.el, ['aria-label', 'tabindex', 'title'])
  }

  componentDidRender() {
    // The options node was swapped (page <-> drawer on a breakpoint change): rebuild the picker on the new one.
    if (this.picker && this.popupEl && this.popupEl !== this.pickerPopupEl) {
      this.picker.destroy()
      this.mountPicker()
    }
    this.picker?.syncTriggerAria({ invalid: this.invalid || this.hasInvalidTextSlotContent, required: this.required })
    setFormValidity(this.internals, {
      required: this.required,
      disabled: this.isDisabled,
      readonly: this.readonly,
      empty: isEmptyValue(this.value),
      anchor: this.el.shadowRoot?.querySelector<HTMLElement>('.ss-main') ?? undefined,
    })
    if (this.refocusTriggerAfterSwap) {
      this.refocusTriggerAfterSwap = false
      this.picker?.focus()
    }
  }

  componentDidLoad() {
    if (!this.selectEl || !this.popupEl || !this.el.shadowRoot) return

    // `multiple` may not yet reflect its final attribute-derived value at connectedCallback time,
    // so a comma-separated string value can slip through un-split. Re-normalize here, once every
    // prop is guaranteed settled, before it's baked into the picker's initial selection.
    const normalizedValue = this.normalizeValue(this.value)
    if (normalizedValue !== this.value) this.value = normalizedValue

    this.readOptionsFromSlot()
    this.mountPicker()
    this.picker?.syncTriggerAria({ invalid: this.invalid || this.hasInvalidTextSlotContent, required: this.required })

    this.syncFormValue(this.value)
    this.initialValue = this.value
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
  listenToClick(ev: MouseEvent) {
    this.picker?.rememberDocumentClick(ev)
    if (this.isInteractionBlocked && ev.target === this.el) {
      stopEventBubbling(ev)
    }
  }

  @ListenToBreakpoints()
  listenToBreakpoint(breakpoints: DsBreakpoints): void {
    const wasBelowLg = this.isBelowLg
    this.isBelowLg = !breakpoints.lg
    // the options move between the page and a drawer: close them, the picker is rebuilt on the new node
    if (wasBelowLg !== this.isBelowLg) {
      // the open drawer or list is about to be removed with focus inside it: put focus back on the trigger
      if (this.el.shadowRoot?.querySelector('.ss-main[aria-expanded="true"]')) this.refocusTriggerAfterSwap = true
      this.picker?.close()
    }
  }

  @Listen('focusin')
  listenToFocusIn(ev: FocusEvent) {
    if (this.focused) return
    this.focused = true
    this.dsFocus.emit(ev)
  }

  @Listen('focusout')
  listenToFocusOut(ev: FocusEvent) {
    const relatedTarget = ev.relatedTarget as Node | null
    // For focus moves inside the shadow root, the browser reports the host as relatedTarget, so those are not a blur.
    if (!this.focused || (relatedTarget && this.el.contains(relatedTarget))) return
    this.focused = false
    this.dsBlur.emit(ev)
  }

  @Listen('reset', { capture: true, target: 'document' })
  listenToReset(ev: UIEvent) {
    const form = ev.target as HTMLElement
    if (form?.contains(this.el)) {
      this.value = this.initialValue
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
    this.region = state.region
    if (this.searchable) {
      this.picker?.updateSearchTexts(state.language)
    }
  }

  /**
   * Opens the select dropdown.
   */
  @Method()
  async open(): Promise<void> {
    this.picker?.open()
  }

  /**
   * Closes the select dropdown.
   */
  @Method()
  async close(): Promise<void> {
    this.picker?.close()
  }

  /**
   * Sets focus on the select trigger.
   */
  @Method()
  async setFocus(): Promise<void> {
    this.picker?.focus()
  }

  /**
   * Removes focus from the select trigger.
   */
  @Method()
  async setBlur(): Promise<void> {
    this.picker?.blur()
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleSlotChange = () => {
    this.readOptionsFromSlot()
    this.refreshSlimData()
  }

  // The picker drives open and close, the drawer follows it; Esc, backdrop and × end in handleDrawerDidDismiss.
  private handleOpenChange = (open: boolean) => {
    if (!this.isBelowLg) return
    if (open) this.drawerEl?.present()
    else this.drawerEl?.dismiss()
  }

  // Focus is in the dialog once it is open: put it where the user types or arrows.
  private handleDrawerDidPresent = () => {
    this.picker?.focusInDrawer()
  }

  private handleDrawerDidDismiss = () => {
    this.picker?.close()
    this.picker?.focus()
  }

  private handleAfterChange(newVal: Option[]) {
    const selected = newVal.filter(o => !o.placeholder)

    if (this.multiple) {
      const values = selected.map(o => o.value)
      this.syncFormValue(values)
      this.value = values
      this.dsChange.emit(values)
    } else {
      const value = selected[0]?.value ?? null
      this.syncFormValue(value)
      this.value = value
      this.dsChange.emit(value)
      raf(() => this.picker?.close())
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

  // `slim-select` (the picker library) uses `MutationObserver` unconditionally during setup —
  // unavailable in Node's SSR mock-doc (`@helvetia-design/core/hydrate`). The picker only matters for
  // user interaction, which SSR output can't have, so skip it there. Called from `componentDidLoad`
  // on first load, and again from `connectedCallback` when reconnecting after being moved in the DOM.
  private mountPicker() {
    if (!this.selectEl || !this.popupEl || !this.el.shadowRoot || typeof MutationObserver === 'undefined') return

    this.pickerPopupEl = this.popupEl
    this.picker = new SelectPickerController({
      touch: this.isBelowLg,
      onOpenChange: this.handleOpenChange,
      selectEl: this.selectEl,
      popupEl: this.popupEl,
      shadowRoot: this.el.shadowRoot,
      triggerId: this.selectId,
      ariaLabel: this.inheritedAttributes['aria-label'],
      tabindex: this.inheritedAttributes['tabindex'],
      language: this.language,
      placeholder: this.placeholder,
      searchable: this.searchable,
      disabled: this.isDisabled,
      readonly: this.readonly,
      multiple: this.multiple,
      clearable: this.clearable,
      data: this.buildSlimData(),
      onChange: newVal => this.handleAfterChange(newVal),
    })
  }

  // Attributes are always strings, so `value="it,ch"` arrives as a single string in
  // multiple mode. Split it into the `string[]` the rest of the component expects.
  private normalizeValue(val: string | string[] | null): string | string[] | null {
    if (this.multiple && typeof val === 'string') {
      return val
        .split(',')
        .map(v => v.trim())
        .filter(v => v.length > 0)
    }
    return val
  }

  private refreshSlimData() {
    this.picker?.setData(this.buildSlimData())
  }

  private buildSlimData() {
    const options = this.options.length > 0 ? this.options : this.slottedOptions
    const optionGroups = this.optionGroups.length > 0 ? this.optionGroups : this.slottedOptionGroups
    return buildSlimData(options, optionGroups, this.placeholder, this.value)
  }

  // Reads ds-select-option / ds-select-optgroup light-DOM children (the HTML-only alternative
  // to the options / optionGroups props) into the same shape those props use.
  private readOptionsFromSlot() {
    const slot = this.el.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])')
    if (!slot) return

    const assignedElements = slot.assignedElements({ flatten: true })
    const optgroups = assignedElements.filter(el => el.tagName.toLowerCase() === 'ds-select-optgroup')

    if (optgroups.length > 0) {
      this.slottedOptionGroups = optgroups.map(el => ({
        label: (el as HTMLDsSelectOptgroupElement).label,
        options: this.mapSelectOptionElements(Array.from(el.querySelectorAll('ds-select-option'))),
      }))
      this.slottedOptions = []
    } else {
      const options = assignedElements.filter(el => el.tagName.toLowerCase() === 'ds-select-option')
      this.slottedOptions = this.mapSelectOptionElements(options)
      this.slottedOptionGroups = []
    }
  }

  private mapSelectOptionElements(elements: Element[]): SelectOption[] {
    return elements.map(el => {
      const option = el as HTMLDsSelectOptionElement
      return {
        label: option.textContent?.trim() ?? '',
        value: option.value,
        disabled: option.disabled,
      }
    })
  }

  private syncFormValue(val: string | string[] | null) {
    if (Array.isArray(val)) {
      const formData = new FormData()
      val.forEach(v => formData.append(this.name, v))
      setFormValue(this.internals, formData)
    } else {
      setFormValue(this.internals, val)
    }
  }

  private syncDisabledState() {
    this.picker?.setDisabled(this.isInteractionBlocked)
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  private renderPopup() {
    return (
      <div
        id="popup"
        class={{
          'is-multiple': this.multiple,
          'is-touch': this.isBelowLg,
        }}
        ref={el => (this.popupEl = el as HTMLDivElement)}
      >
        {/* Hidden ds-select-option / ds-select-optgroup children — the HTML-only alternative to options/optionGroups */}
        <slot onSlotchange={this.handleSlotChange}></slot>
      </div>
    )
  }

  render() {
    return (
      <Field
        disabled={this.isDisabled}
        color={this.color}
        invalid={this.invalid || this.hasInvalidTextSlotContent}
        label={this.label}
        description={this.description}
        invalidText={this.invalidText}
        hasInvalidTextSlot={this.hasInvalidTextSlotContent}
        required={this.required}
        language={this.language}
        inputId={this.selectId}
        onClick={ev => this.dsClick.emit(ev)}
      >
        {/* Hidden native select — slim-select enhances this and manages its own accessible trigger */}
        <select
          name={this.name}
          multiple={this.multiple}
          required={this.required}
          disabled={this.isDisabled}
          aria-hidden="true"
          tabindex={-1}
          ref={el => (this.selectEl = el as HTMLSelectElement)}
        />
        {/* Slim-select mounts its dropdown content here via contentLocation */}
        {this.isBelowLg ? (
          <ds-drawer
            ref={el => (this.drawerEl = el as HTMLDsDrawerElement)}
            closable
            backdropDismiss
            label={this.label || this.placeholder || this.inheritedAttributes['aria-label']}
            onDsDidPresent={this.handleDrawerDidPresent}
            onDsDidDismiss={this.handleDrawerDidDismiss}
          >
            {this.label && <p class="drawer-title">{this.label}</p>}
            {this.renderPopup()}
          </ds-drawer>
        ) : (
          this.renderPopup()
        )}
      </Field>
    )
  }
}

let SelectIds = 0
