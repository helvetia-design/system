import { Component, Element, Event, EventEmitter, h, Host, Listen, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { ariaBooleanToString, Logger, type LogInstance, hasValue, OneOf, Type } from '@utils'
import { DsComponentInterface, DsConfigObserver, DsConfigState, ListenToConfig } from '@global'
import {
  ACCORDION_SUMMARY_LEVELS,
  ACCORDION_MARKERS,
  ACCORDION_MARKER_POSITIONS,
  type AccordionSummaryLevel,
  type AccordionMarker,
  type AccordionMarkerPosition,
  type AccordionToggleDetail,
  type AccordionToggle,
} from '../accordion/accordion.interfaces'
import {
  createAccordionId,
  emitToggle,
  isOwnContentTransition,
  isNestedInteractiveClick,
  renderMarker,
  shouldCloseForGroup,
  startsExpandTransition,
} from '../accordion/accordion.utils'
import { ACCORDION_LIST_SIZES, type AccordionListSize } from './accordion-list.interfaces'

/**
 * Accordion list is an expandable list row: bottom border, row padding, hover and active backgrounds.
 * Stack rows as siblings; nest a row by putting it in the parent's `content` slot, where it is indented.
 * Wrap rows in `ds-list > li` only for list semantics or to size (`size="lg"`) and invert them together.
 * For a standalone collapsible section use `ds-accordion`.
 *
 * @slot content - The collapsible content of the row, hidden by default and visible when the row is open. Put nested `ds-accordion-list` rows here with `slot="content"`.
 * @slot - Same as content
 * @slot summary - The always visible summary of the row, which serves as the toggle button.
 * @part header - The heading element (`h1`–`h5`, set by `summary-level`) that wraps the summary button.
 * @part summary - The toggle button with the summary label and the marker. It draws the row's bottom line and its hover and pressed background.
 * @part marker - The icon that shows whether the row is open or closed. Not rendered when `marker="none"`.
 * @part content - The collapsible panel below the summary, holding the `content` slot. Hidden while the row is closed.
 *
 * @variant is-lg - Large size, increasing the minimum height of the row. Set with the `size` prop; nested rows inherit it.
 * @variant is-inverted - Inverted color scheme for use on dark backgrounds such as the primary surface.
 */
@Component({
  tag: 'ds-accordion-list',
  styleUrl: 'accordion-list.host.scss',
  shadow: true,
})
export class AccordionList implements DsComponentInterface, DsConfigObserver {
  private accordionId = createAccordionId()

  @State() animated = true
  @State() isAnimating = false

  @Element() el!: HTMLStencilElement

  log!: LogInstance

  @Logger('accordion-list')
  createLogger(log: LogInstance) {
    this.log = log
  }

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the row is open.
   */
  @Prop({ reflect: true, mutable: true })
  @Type('boolean')
  open: boolean = false

  /**
   * If `true`, the user cannot open or close the row.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * The name of the group the row belongs to. Rows and `ds-accordion` elements with the same group name
   * automatically close when another one in the same group is opened.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly group: string = ''

  /**
   * If `true`, the row uses an inverted color scheme for use on dark backgrounds such as the primary surface.
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * The size of the row. If not set, the size of an enclosing `ds-list` or the default (base) size is used.
   * Nested rows inherit the size of their parent row.
   */
  @Prop()
  @OneOf(ACCORDION_LIST_SIZES)
  readonly size?: AccordionListSize

  /**
   * The heading level of the summary
   */
  @Prop()
  @OneOf(ACCORDION_SUMMARY_LEVELS)
  readonly summaryLevel: AccordionSummaryLevel = 'h3'

  /**
   * The marker variant. If not set, a caret that turns when the row opens. `plus`: a plus that turns into a cross.
   * `plus-minus`: a plus when closed and a minus when open. `none`: no marker.
   */
  @Prop()
  @OneOf(ACCORDION_MARKERS)
  readonly marker?: AccordionMarker

  /**
   * The position of the marker.
   */
  @Prop()
  @OneOf(ACCORDION_MARKER_POSITIONS)
  readonly markerPosition?: AccordionMarkerPosition

  /**
   * Emitted when the row is opened or closed.
   */
  @Event() dsToggle!: EventEmitter<AccordionToggleDetail>

  /**
   * Emitted when the row is opened.
   */
  @Event() dsOpened!: EventEmitter<AccordionToggleDetail>

  /**
   * Emitted when the row is closed.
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

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    return (
      <Host
        class={{
          'is-inverted': this.inverted,
          [`is-${this.size}`]: hasValue(this.size),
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
            class={{ 'has-marker-left': this.markerPosition === 'left' }}
          >
            <span id="label">
              <slot name="summary"></slot>
            </span>
            {this.marker !== 'none' && renderMarker(this.marker, this.open)}
          </button>
        </this.summaryLevel>
        {/* ---------------------------------------- */}
        {/* Content                                  */}
        {/* ---------------------------------------- */}
        <div
          id="content"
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
