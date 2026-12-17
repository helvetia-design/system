import { Component, Element, h, Host, Prop, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import { Logger, type LogInstance, OneOf, Type } from '@utils'
import {
  CHOICE_LIST_INDICATORS,
  CHOICE_LIST_SELECTIONS,
  type ChoiceListIndicator,
  type ChoiceListSelection,
} from '../choice-list.interfaces'

/**
 * Choice item is one row of a `ds-choice-list`. The list sets its role, selected state and marker.
 *
 * @slot start - Static content before the label, such as an icon. No interactive elements.
 * @slot end - Static content after the label, such as a badge. No interactive elements.
 *
 * @part item - The row container (a link or button when the list has `selection="none"`).
 * @part label - The label text.
 * @part description - The description text, only if the `description` prop is set.
 * @part indicator - The selection marker, only in a selectable list.
 *
 * @variant is-inverted - Inverted color scheme for use on dark backgrounds such as the primary surface.
 */
@Component({
  tag: 'ds-choice-item',
  styleUrl: 'choice-item.host.scss',
  shadow: true,
})
export class ChoiceItem implements DsComponentInterface {
  log!: LogInstance

  @Logger('choice-item')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * The description text displayed below the label.
   */
  @Prop()
  @Type('string')
  readonly description: string = ''

  /**
   * If `true`, the row cannot be selected or activated. It is not focusable and is announced as disabled.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * The URL a row links to. Only used when the list has `selection="none"`; ignored otherwise.
   */
  @Prop()
  @Type('string')
  readonly href: string = ''

  /**
   * The label text of the row. The option is named from its visible content: label, description and slotted text.
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * The value the list reports when this row is selected.
   */
  @Prop()
  @Type('string')
  readonly value: string = ''

  /**
   * Set by the parent `ds-choice-list`: the selection mode.
   * @internal
   */
  @Prop()
  @OneOf(CHOICE_LIST_SELECTIONS)
  readonly groupSelection: ChoiceListSelection = 'none'

  /**
   * Set by the parent `ds-choice-list`: the marker.
   * @internal
   */
  @Prop()
  @OneOf(CHOICE_LIST_INDICATORS)
  readonly groupIndicator: ChoiceListIndicator = 'none'

  /**
   * Set by the parent `ds-choice-list`: the row is disabled by its `ds-choice-group`.
   * @internal
   */
  @Prop()
  @Type('boolean')
  readonly groupDisabled: boolean = false

  /**
   * Set by the parent `ds-choice-list`: the row is last in its group or sits before a group, so it has no line below.
   * @internal
   */
  @Prop()
  @Type('boolean')
  readonly groupEdge: boolean = false

  /**
   * Set by the parent `ds-choice-list`: whether this row is selected.
   * @internal
   */
  @Prop()
  @Type('boolean')
  readonly selected: boolean = false

  /**
   * Set by the parent `ds-choice-list`: whether this row is the tab stop of the listbox.
   * @internal
   */
  @Prop()
  @Type('boolean')
  readonly focusable: boolean = false

  /**
   * Set by the parent `ds-choice-list`: the inverted color scheme.
   * @internal
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentDidLoad() {
    this.warn()
  }

  @Watch('groupSelection')
  groupSelectionChanged() {
    this.warn()
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private warn() {
    if (this.groupSelection === 'none') return
    if (this.el.querySelector('a, button, input, select, textarea, [tabindex]')) {
      console.warn('[ds-choice-item] A slotted element is focusable. Rows of a listbox take static content only.')
    }
    if (this.href) {
      console.warn('[ds-choice-item] `href` is ignored when the list has `selection="single"` or "multiple".')
    }
  }

  private get isDisabled() {
    return this.disabled || this.groupDisabled
  }

  // A disabled link has no href, but a click must still not reach the consumer
  private blockDisabled = (ev: MouseEvent) => {
    if (!this.isDisabled) return
    ev.preventDefault()
    ev.stopPropagation()
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  private renderContent() {
    const hasControl = this.groupIndicator === 'control'
    const hasCheck = this.groupIndicator === 'check'
    const radio = this.groupSelection === 'single'

    return [
      hasControl && (
        <span id="control" part="indicator" class={{ 'is-radio': radio, 'is-checkbox': !radio }} aria-hidden="true">
          {!radio && <ds-icon name="check"></ds-icon>}
        </span>
      ),
      <slot name="start"></slot>,
      <div id="content">
        {this.label && (
          <span id="label" part="label">
            {this.label}
          </span>
        )}
        {this.description && (
          <span id="description" part="description">
            {this.description}
          </span>
        )}
      </div>,
      <slot name="end"></slot>,
      hasCheck && <ds-icon id="check" part="indicator" name="check" aria-hidden="true"></ds-icon>,
    ]
  }

  render() {
    const isOption = this.groupSelection !== 'none'

    let row
    if (isOption) {
      row = (
        <div id="item" part="item">
          {this.renderContent()}
        </div>
      )
    } else if (this.href) {
      // No href, so a disabled link is not focusable
      row = (
        <a
          id="item"
          part="item"
          href={this.isDisabled ? undefined : this.href}
          role={this.isDisabled ? 'link' : undefined}
          aria-disabled={this.isDisabled ? 'true' : undefined}
          onClick={this.blockDisabled}
        >
          {this.renderContent()}
        </a>
      )
    } else {
      row = (
        <button
          id="item"
          part="item"
          type="button"
          disabled={this.isDisabled}
          aria-disabled={this.isDisabled ? 'true' : undefined}
          onClick={this.blockDisabled}
        >
          {this.renderContent()}
        </button>
      )
    }

    return (
      <Host
        role={isOption ? 'option' : 'listitem'}
        aria-selected={isOption ? String(this.selected) : undefined}
        aria-disabled={isOption && this.isDisabled ? 'true' : undefined}
        tabindex={isOption && !this.isDisabled ? (this.focusable ? '0' : '-1') : undefined}
        class={{
          'is-inverted': this.inverted,
          'has-no-divider': this.groupEdge,
        }}
      >
        {row}
      </Host>
    )
  }
}
