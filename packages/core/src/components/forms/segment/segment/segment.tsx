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
  byTagName,
  deserializeBooleanAttribute,
  directChildren,
  Logger,
  type LogInstance,
  stopEventBubbling,
  isDescendant,
  isOutside,
  ListenToResize,
  hasValue,
  Type,
  watchInvalidTextSlot,
  setFormValue,
  setFormValidity,
  isEmptyValue,
} from '@utils'
import { Field, FieldInterface } from '../../input/field.util'
import { DsComponentInterface, defaultConfig, DsConfigState, DsLanguage, DsRegion, ListenToConfig } from '@global'
import { SegmentItemInterface } from '../segment-item.type'
import { SegmentBlurDetail, SegmentFocusDetail, SegmentChangeDetail } from '../segment-item.interfaces'
import { HTMLStencilElement } from '@stencil/core/internal'

/**
 * Segment renders a group of button-like controls for selecting a single option from multiple choices with toggle behavior.
 *
 * @slot - One or more ds-segment-item elements.
 * @slot invalid-text - Overrides the `invalidText` prop with custom markup, shown instead of the description when `invalid` is `true`.
 * @part segment - The segment container element.
 */
@Component({
  tag: 'ds-segment',
  styleUrl: 'segment.host.scss',
  shadow: true,
  formAssociated: true,
})
export class Segment implements DsComponentInterface, Omit<FieldInterface, 'color'> {
  inputId = `ds-sg-${segmentIds++}`

  log!: LogInstance
  @Logger('segment')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement
  @AttachInternals() internals!: ElementInternals

  @State() language: DsLanguage = defaultConfig.language
  @State() region: DsRegion = defaultConfig.region
  @State() items: SegmentItemInterface[] = []
  @State() autoVertical = false
  @State() hasInvalidTextSlotContent = false
  @State() private fieldsetDisabled = false

  private disconnectInvalidTextSlotWatcher?: () => void
  private initialValue?: any | null
  private resizeObserver?: ResizeObserver
  // Natural (horizontal) offsetWidth of #group, stored just before going auto-vertical.
  // Used to decide when there is enough room to go back to horizontal layout.
  private lastNaturalWidth = 0

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true`, the segment items can be deselected.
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
   * If `true`, the segment only shows icons without labels.
   */
  @Prop()
  @Type('boolean')
  readonly iconOnly: boolean = false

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
   * Shows a loading indicator at the end of the input and replaces the end slot content.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly loading: boolean = false

  /**
   * The name of the segment items in the group. Child items will inherit the name.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly name: string = this.inputId

  /**
   * If `true` the element can not mutated, meaning the user can not edit the control.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly readonly: boolean = false

  /**
   * If `true`, the user must fill in a value before submitting a form.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly required: boolean = true

  @AttrDeserialize('required')
  private deserializeRequired(value: unknown): boolean {
    return deserializeBooleanAttribute(value)
  }

  /**
   * The value of the segment group.
   */
  @Prop({ mutable: true, reflect: true }) value?: any | null
  @Watch('value')
  valueChanged() {
    this.updateFormValue()
  }

  /**
   * Displays the segment items vertically
   */
  @Prop()
  @Type('boolean')
  readonly vertical: boolean = false

  /**
   * Displays the segment items vertically on mobile
   */
  @Prop()
  @Type('boolean')
  readonly verticalOnMobile: boolean = false

  /**
   * If `true`, segment items expand to fill the available width equally.
   */
  @Prop()
  @Type('boolean')
  readonly wide: boolean = false

  /**
   * Emitted when the control loses focus.
   */
  @Event() dsBlur!: EventEmitter<SegmentBlurDetail>

  /**
   * Emitted when the input value has changed.
   */
  @Event() dsChange!: EventEmitter<SegmentChangeDetail>

  /**
   * Emitted when the input has focus.
   */
  @Event() dsFocus!: EventEmitter<SegmentFocusDetail>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback() {
    this.initialValue = this.value
    this.updateFormValue()
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.updateLayout()
        this.updatePill()
      })
      this.resizeObserver.observe(this.el)
    }
    this.disconnectInvalidTextSlotWatcher = watchInvalidTextSlot(this.el, hasContent => {
      this.hasInvalidTextSlotContent = hasContent
    })
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect()
    this.disconnectInvalidTextSlotWatcher?.()
  }

  componentDidLoad() {
    this.handleSlotChange()
  }

  componentDidRender() {
    this.updatePill()
    setFormValidity(this.internals, {
      required: this.required,
      disabled: this.isDisabled,
      readonly: this.readonly,
      empty: isEmptyValue(this.value),
      anchor: this.el.shadowRoot?.querySelector('input') ?? undefined,
    })
  }

  formDisabledCallback(disabled: boolean) {
    this.fieldsetDisabled = disabled
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('dsWillUpdate', { capture: true, target: 'document' })
  listenToDsWillUpdate(ev: UIEvent) {
    if (isDescendant(this.el, ev.target as HTMLElement)) {
      stopEventBubbling(ev)
      this.handleSlotChange()
    }
  }

  @Listen('reset', { capture: true, target: 'document' })
  listenToReset(ev: UIEvent) {
    const formElement = ev.target as HTMLElement
    if (formElement?.contains(this.el)) {
      this.value = this.initialValue
    }
  }

  /**
   * The individual segment items' native `<input>`s live inside this component's own shadow root, so a
   * `focusout` fired when focus moves between them never leaves the host — only once focus leaves the group
   * entirely does `relatedTarget` fall outside `this.el`, and that's the only time `dsBlur` should fire.
   * `focusout` is composed, so this listener (attached to the host by default) still receives it, and the
   * platform retargets `relatedTarget` the same way it retargets `target` — so a related target that's still
   * a descendant resolves to that descendant element, not something inside its own shadow tree.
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

  /** @internal */
  @Method()
  @ListenToResize()
  async listenToResize(): Promise<void> {
    this.updateLayout()
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleInputChange = (itemValue: any) => {
    if (this.isInteractionBlocked) return
    this.value = itemValue
    this.dsChange.emit(this.value)
  }

  // Native radio never fires "change" when clicking an already-checked item,
  // so onClick is the only hook for deselection.
  private handleInputClick = (ev: MouseEvent, itemValue: any) => {
    // Native radios ignore `readOnly`, so cancel the click to keep the checked state in sync with `value`
    if (this.readonly) {
      ev.preventDefault()
      return
    }
    if (!this.allowEmptySelection || this.isDisabled) return
    if (this.value === itemValue) {
      ev.preventDefault()
      this.value = undefined
      this.dsChange.emit(this.value)
    }
  }

  private handleSlotChange = () => {
    this.readItemsFromSlot()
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

  private updateFormValue() {
    setFormValue(this.internals, this.value ?? null)
  }

  private readItemsFromSlot() {
    const slot = this.el.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])')

    // Scoped SSR has no shadow root and no slot element: read the items from the light DOM instead.
    const assignedElements = this.el.shadowRoot
      ? slot?.assignedElements({ flatten: true })
      : directChildren(this.el, byTagName('DS-SEGMENT-ITEM'))

    if (assignedElements) {
      const segmentItems = assignedElements.filter(el => el.tagName.toLowerCase() === 'ds-segment-item')

      this.items = segmentItems.map(el => {
        const item = el as HTMLDsSegmentItemElement
        return {
          label: item.label,
          value: item.value,
          description: item.description,
          icon: item.icon,
          svg: item.svg,
          badge: item.badge,
          badgeLabel: item.badgeLabel,
        }
      })
      this.updateLayout()
    }
  }

  private updatePill = () => {
    const group = this.el.shadowRoot?.querySelector<HTMLDivElement>('#group')
    const pill = this.el.shadowRoot?.querySelector<HTMLDivElement>('#pill')
    if (!group || !pill) return

    const selectedLabel = group.querySelector<HTMLLabelElement>('label:has(input:checked)')
    if (!selectedLabel) {
      group.classList.remove('has-pill')
      pill.style.display = 'none'
      return
    }

    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = selectedLabel

    // No layout (SSR renderer: offsets are undefined; hidden: 0) — keep the label drawing the selection.
    if (!offsetWidth) return

    // classList instead of @State: updatePill runs in componentDidRender, where a state change forces a second render.
    group.classList.add('has-pill')
    const pillStyle = {
      display: 'block',
      left: `${offsetLeft}px`,
      top: `${offsetTop}px`,
      width: `${offsetWidth}px`,
      height: `${offsetHeight}px`,
    }
    for (const [property, value] of Object.entries(pillStyle)) {
      if (pill.style.getPropertyValue(property) !== value) pill.style.setProperty(property, value)
    }
  }

  // Checks whether items overflow the available host width and switches between
  // horizontal (default) and vertical layout automatically.
  // Manual `vertical` and `wide` props always take precedence.
  private updateLayout = () => {
    if (this.vertical || this.wide) {
      if (this.autoVertical) this.autoVertical = false
      return
    }

    const group = this.el.shadowRoot?.querySelector<HTMLDivElement>('#group')
    if (!group) return

    if (this.autoVertical) {
      // Go back to horizontal once there is enough room again.
      if (this.el.clientWidth >= this.lastNaturalWidth) {
        this.autoVertical = false
      }
    } else {
      // Store the natural (horizontal) width before potentially going vertical
      // so we have a threshold to compare against when the viewport widens.
      this.lastNaturalWidth = group.offsetWidth
      if (group.offsetWidth > this.el.clientWidth) {
        this.autoVertical = true
      }
    }
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isInvalid = this.invalid || this.hasInvalidTextSlotContent

    return (
      <Field
        role="fieldset"
        disabled={this.isDisabled}
        color={'primary'}
        invalid={isInvalid}
        loading={this.loading}
        label={this.label}
        description={this.description}
        invalidText={this.invalidText}
        hasInvalidTextSlot={this.hasInvalidTextSlotContent}
        required={this.required}
        language={this.language}
        cssClasses={{
          'is-wide': this.wide,
          'is-vertical': this.vertical,
          'is-vertical-on-mobile': this.verticalOnMobile,
          'is-auto-vertical': this.autoVertical,
        }}
        onSlotChange={this.handleSlotChange}
      >
        <div id="group">
          <div id="pill"></div>
          {this.items.map(item => {
            // After the text, in the flow (icon-only: floating at the end, there is no text to overlap)
            const badge = hasValue(item.badge) ? (
              <ds-badge
                class={{ 'is-floating': this.iconOnly }}
                size="sm"
                value={item.badge}
                label={item.badgeLabel}
              ></ds-badge>
            ) : (
              ''
            )
            const name = item.description ? `${item.label}, ${item.description}` : item.label

            return (
              <label
                key={item.value}
                class={{
                  'is-selected': item.value === this.value,
                }}
                aria-invalid={isInvalid ? 'true' : null}
                aria-disabled={this.isDisabled ? 'true' : null}
                {...(this.iconOnly
                  ? {
                      'aria-label': `${name}${hasValue(item.badge) ? ` ${item.badgeLabel || item.badge}` : ''}`,
                      'title': name,
                    }
                  : {})}
              >
                <input
                  type="radio"
                  name={this.name}
                  disabled={this.isDisabled}
                  readOnly={this.readonly}
                  value={item.value}
                  checked={item.value === this.value}
                  onClick={ev => this.handleInputClick(ev, item.value)}
                  onChange={() => this.handleInputChange(item.value)}
                  aria-invalid={isInvalid ? 'true' : null}
                />
                {item.icon && <ds-icon name={item.icon}></ds-icon>}
                {item.svg && <ds-icon svg={item.svg}></ds-icon>}
                {!this.iconOnly && (
                  <span id="content">
                    <span class="item-label">
                      {item.label}
                      {badge}
                    </span>
                    {item.description && <span class="description">{item.description}</span>}
                  </span>
                )}
                {this.iconOnly && badge}
              </label>
            )
          })}
        </div>
        <div>
          <slot onSlotchange={() => this.handleSlotChange()}></slot>
        </div>
      </Field>
    )
  }
}

let segmentIds = 0
