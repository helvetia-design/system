import { Component, Element, Event, EventEmitter, h, Host, Listen, Method, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { ariaBooleanToString, Logger, type LogInstance, hasValue, OneOf, Type } from '@utils'
import { DsComponentInterface, DsConfigObserver, DsConfigState, ListenToConfig } from '@global'
import {
  ACCORDION_SUMMARY_LEVELS,
  ACCORDION_MARKERS,
  ACCORDION_MARKER_POSITIONS,
  ACCORDION_BUTTON_COLORS,
  ACCORDION_BUTTON_SIZES,
  type AccordionSummaryLevel,
  type AccordionMarker,
  type AccordionMarkerPosition,
  type AccordionButtonColor,
  type AccordionButtonSize,
  type AccordionToggleDetail,
  type AccordionToggle,
} from './accordion.interfaces'
import {
  createAccordionId,
  emitToggle,
  isOwnContentTransition,
  isNestedInteractiveClick,
  renderMarker,
  shouldCloseForGroup,
  startsExpandTransition,
} from './accordion.utils'

/**
 * Accordion displays collapsible content sections with open/close toggle buttons and optional animations.
 * Perfect for organizing large amounts of content into logical, expandable groups.
 *
 * @slot content - The content slot defines the collapsible content of the accordion, which is hidden by default and becomes visible when the accordion is opened.
 * @slot summary - The summary slot defines the summary of the accordion, which is always visible and serves as the toggle button to open or close the accordion. Use plain text only: interactive content such as links or inputs is not announced as a control.
 * @slot - Same as content
 * @part header - The heading element (`h1`–`h5`, set by `summary-level`) that wraps the summary button.
 * @part summary - The toggle button with the summary label and the marker.
 * @part marker - The icon that shows whether the accordion is open or closed. Not rendered when `marker="none"`.
 * @part content - The collapsible panel below the summary, holding the `content` slot. Hidden while the accordion is closed.
 *
 * @variant is-inverted - Inverted color scheme for use on dark backgrounds such as the primary surface.
 */
@Component({
  tag: 'ds-accordion',
  styleUrl: 'accordion.host.scss',
  shadow: true,
})
export class Accordion implements DsComponentInterface, DsConfigObserver {
  private accordionId = createAccordionId()
  private warnedXlButtonSize = false

  @State() animated = true
  @State() isAnimating = false

  @Element() el!: HTMLStencilElement

  log!: LogInstance

  @Logger('accordion')
  createLogger(log: LogInstance) {
    this.log = log
  }

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the accordion is open.
   */
  @Prop({ reflect: true, mutable: true })
  @Type('boolean')
  open: boolean = false

  /**
   * If `true`, the user cannot open or close the accordion.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * The name of the group the accordion belongs to. Accordions with the same group name will automatically
   * close when another accordion in the same group is opened.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly group: string = ''

  /**
   * If `true`, the accordion uses an inverted color scheme for use on dark backgrounds such as the primary surface.
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * The heading level of the summary
   */
  @Prop()
  @OneOf(ACCORDION_SUMMARY_LEVELS)
  readonly summaryLevel: AccordionSummaryLevel = 'h3'

  /**
   * The visual heading level of the summary.
   */
  @Prop()
  @OneOf(ACCORDION_SUMMARY_LEVELS)
  readonly summaryVisualLevel?: AccordionSummaryLevel

  /**
   * If `true` the summary is styled as a title.
   */
  @Prop()
  @Type('boolean')
  readonly summaryTitle: boolean = false

  /**
   * The marker variant. If unset the caret is used, `plus` shows a plus icon, `plus-minus` shows a plus icon
   * when closed and a minus icon when open, and `none` hides the marker.
   * In `button` mode the marker is shown next to the label unless `none`, and is replaced by the button icons if set.
   */
  @Prop()
  @OneOf(ACCORDION_MARKERS)
  readonly marker?: AccordionMarker

  /**
   * The position of the marker. Only applies if `button` is `false`.
   */
  @Prop()
  @OneOf(ACCORDION_MARKER_POSITIONS)
  readonly markerPosition?: AccordionMarkerPosition

  /**
   * Displays the summary as a button.
   */
  @Prop()
  @Type('boolean')
  readonly button: boolean = false

  /**
   * If `true` the button is expanded to full width. Only applies if `button` is `true`.
   */
  @Prop()
  @Type('boolean')
  readonly buttonWide: boolean = false

  /**
   * The color of the button. Only applies if `button` is `true`.
   */
  @Prop()
  @OneOf(ACCORDION_BUTTON_COLORS)
  readonly buttonColor: AccordionButtonColor = 'primary'

  /**
   * The size of the button. Only applies if `button` is `true`.
   * The value `xl` is deprecated and renders as `lg`. Removed in 1.0.0.
   */
  @Prop()
  @OneOf(ACCORDION_BUTTON_SIZES)
  readonly buttonSize?: AccordionButtonSize

  /**
   * Label of the open trigger button
   */
  @Prop()
  @Type('string')
  readonly buttonLabelOpen: string = ''

  /**
   * `ds-icon` name of the open trigger button
   */
  @Prop()
  @Type('string')
  readonly buttonIconOpen: string = ''

  /**
   * Label of the close trigger button
   */
  @Prop()
  @Type('string')
  readonly buttonLabelClose: string = ''

  /**
   * `ds-icon` name of the close trigger button
   */
  @Prop()
  @Type('string')
  readonly buttonIconClose: string = ''

  /**
   * Emitted when the accordion is opened or closed.
   */
  @Event() dsToggle!: EventEmitter<AccordionToggleDetail>

  /**
   * Emitted when the accordion is opened.
   */
  @Event() dsOpened!: EventEmitter<AccordionToggleDetail>

  /**
   * Emitted when the accordion is closed.
   */
  @Event() dsClosed!: EventEmitter<AccordionToggleDetail>

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @Listen('dsOpened', { target: 'window' })
  listenToDsOpened(event: AccordionToggle) {
    if (shouldCloseForGroup({ id: this.accordionId, group: this.group, open: this.open }, event)) this.setOpen(false)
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
    this.animated = state.animated
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private handleToggle(event: MouseEvent, open: boolean) {
    if (this.disabled) return

    // ignore clicks on nested interactive elements to allow them in the summary
    if (isNestedInteractiveClick(event)) return

    this.setOpen(open)
  }

  private setOpen(open: boolean) {
    this.isAnimating = startsExpandTransition(this.animated, this.el)

    this.open = open

    emitToggle(this, { id: this.accordionId, group: this.group, open })
  }

  private handleContentTransitionEnd = (event: TransitionEvent) => {
    if (this.animated && isOwnContentTransition(event)) {
      this.isAnimating = false
    }
  }

  @Watch('buttonSize')
  buttonSizeChanged() {
    if (this.buttonSize !== 'xl' || this.warnedXlButtonSize) return
    this.warnedXlButtonSize = true
    console.warn('[ds-accordion] `button-size="xl"` is deprecated. Use `lg` instead. Removed in 1.0.0.')
  }

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad() {
    this.buttonSizeChanged()
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isButton = this.button
    const hasButtonIcon = !!this.buttonIconOpen || !!this.buttonIconClose
    const buttonSize = this.buttonSize === 'xl' ? 'lg' : this.buttonSize
    const showMarker = this.marker !== 'none' && !hasButtonIcon
    const MarkerIcon = renderMarker(this.marker, this.open)

    return (
      <Host
        class={{
          'is-button': isButton || hasButtonIcon,
          'is-inverted': this.inverted,
          'is-title': this.summaryTitle === true || hasValue(this.summaryVisualLevel),
          [`is-${this.summaryVisualLevel}`]: !!this.summaryVisualLevel,
          'is-animated': !!this.animated,
          'is-animating': !!this.animated && this.isAnimating,
          'is-disabled': this.disabled,
        }}
      >
        {/* ---------------------------------------- */}
        {/* Summary                                  */}
        {/* ---------------------------------------- */}
        <this.summaryLevel id="header" part="header">
          <button
            type="button"
            aria-expanded={ariaBooleanToString(this.open)}
            aria-controls="content"
            id="summary"
            part="summary"
            disabled={this.disabled}
            onClick={ev => this.handleToggle(ev, !this.open)}
            class={{
              'ds-button': isButton,
              'is-wide': this.buttonWide,
              [`is-${this.buttonColor}`]: !!this.buttonColor,
              [`is-${buttonSize}`]: !!buttonSize,
              'is-inverted': isButton && this.inverted,
              'is-disabled': isButton && this.disabled,
              'has-marker-left': this.markerPosition === 'left',
            }}
          >
            {/* ---------------------------------------- */}
            {/* Summary Button Icon                      */}
            {/* ---------------------------------------- */}
            {hasButtonIcon ? (
              <ds-icon
                id="marker"
                part="marker"
                name={this.open ? this.buttonIconOpen : this.buttonIconClose}
              ></ds-icon>
            ) : (
              isButton && this.marker !== 'none' && MarkerIcon
            )}
            {/* ---------------------------------------- */}
            {/* Summary Label                            */}
            {/* ---------------------------------------- */}
            <span id="label" class={{ 'is-button': isButton }}>
              <slot name="summary">{this.open ? this.buttonLabelOpen : this.buttonLabelClose}</slot>
            </span>
            {/* ---------------------------------------- */}
            {/* Summary Marker                           */}
            {/* ---------------------------------------- */}
            {!isButton && showMarker && MarkerIcon}
          </button>
        </this.summaryLevel>
        {/* ---------------------------------------- */}
        {/* Content                                  */}
        {/* ---------------------------------------- */}
        <div
          id="content"
          role="region"
          aria-labelledby="summary"
          part="content"
          hidden={!this.open}
          onTransitionEnd={this.handleContentTransitionEnd}
          onTransitionCancel={this.handleContentTransitionEnd}
        >
          <div id="inner">
            <slot name="content" />
            <slot />
          </div>
        </div>
      </Host>
    )
  }
}
