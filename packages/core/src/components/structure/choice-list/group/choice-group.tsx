import { Component, Element, Event, EventEmitter, h, Host, Method, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { defaultConfig, DsComponentInterface, DsConfigState, DsLanguage, ListenToConfig } from '@global'
import { Logger, type LogInstance, OneOf, Required, Type } from '@utils'
import {
  CHOICE_LIST_SELECTIONS,
  type ChoiceGroupToggleDetail,
  type ChoiceListSelection,
} from '../choice-list.interfaces'
import { i18nDsChoiceGroup } from './choice-group.i18n'
import { isOwnContentTransition, startsExpandTransition } from '../../accordion/accordion.utils'

/**
 * Choice group sets a heading above a run of `ds-choice-item` rows inside a `ds-choice-list`.
 * The list sets its role and passes the selection mode and color scheme.
 *
 * @slot - The `ds-choice-item` rows of the group.
 * @part heading - The heading text, or the toggle button of a collapsible list.
 *
 * @variant is-inverted - Inverted color scheme for use on dark backgrounds such as the primary surface.
 */
@Component({
  tag: 'ds-choice-group',
  styleUrl: 'choice-group.host.scss',
  shadow: true,
})
export class ChoiceGroup implements DsComponentInterface {
  log!: LogInstance

  @Logger('choice-group')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true`, all rows of the group are disabled.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * The heading text. It names the group for assistive technology.
   */
  @Prop()
  @Required()
  @Type('string')
  readonly label: string = ''

  /**
   * If `true`, the rows are shown. Only used when the list is `collapsible`. Without it, the group
   * holding the selected row starts open, or the first group when nothing is selected.
   */
  @Prop({ mutable: true, reflect: true })
  @Type('boolean')
  open?: boolean

  /**
   * Set by the parent `ds-choice-list`: the groups fold.
   * @internal
   */
  @Prop()
  @Type('boolean')
  readonly collapsible: boolean = false

  /**
   * Set by the parent `ds-choice-list`: how many rows of the group are selected.
   * @internal
   */
  @Prop()
  @Type('number')
  readonly selectedCount: number = 0

  /**
   * Emitted after the user opens or closes the group.
   */
  @Event() dsToggle!: EventEmitter<ChoiceGroupToggleDetail>

  @State() animated = true
  @State() language: DsLanguage = defaultConfig.language
  @State() isAnimating = false

  /**
   * Set by the parent `ds-choice-list`: the selection mode.
   * @internal
   */
  @Prop()
  @OneOf(CHOICE_LIST_SELECTIONS)
  readonly groupSelection: ChoiceListSelection = 'none'

  /**
   * Set by the parent `ds-choice-list`: the inverted color scheme.
   * @internal
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * WATCHERS
   * ─────────────────────────────────────────────────────
   */

  // The list owns the state of the rows, so it re-syncs them
  @Watch('disabled')
  disabledChanged() {
    this.notifyList()
  }

  // A group opened from outside needs its rows in the tab order
  @Watch('open')
  openChanged(open?: boolean) {
    this.notifyList()
    // Rows that fold away under focus would drop it to the body
    if (!open && this.el.contains(document.activeElement)) this.el.shadowRoot?.getElementById('toggle')?.focus()
  }

  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.animated = state.animated
    this.language = state.language
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private notifyList() {
    this.el.dispatchEvent(new CustomEvent('dsChoiceGroupSync', { bubbles: true }))
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleToggle = () => {
    const open = !this.open
    this.isAnimating = startsExpandTransition(this.animated, this.el)
    // Emit first: the list stops applying its default rule to a group the user has touched, before `open` re-syncs it
    this.dsToggle.emit({ open })
    this.open = open
    this.notifyList()
  }

  private handleTransitionEnd = (event: TransitionEvent) => {
    if (this.animated && isOwnContentTransition(event)) this.isAnimating = false
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isNone = this.groupSelection === 'none'
    const rowsRole = isNone ? 'list' : 'listbox'

    if (!this.collapsible) {
      return (
        <Host
          role={isNone ? 'listitem' : 'group'}
          aria-label={isNone ? undefined : this.label || undefined}
          class={{ 'is-inverted': this.inverted }}
        >
          {/* The label names the group; the visible heading would only repeat it */}
          <div id="heading" part="heading" aria-hidden="true">
            {this.label}
          </div>
          <div id="rows" role={isNone ? 'list' : undefined} aria-label={isNone ? this.label || undefined : undefined}>
            <slot onSlotchange={() => this.notifyList()}></slot>
          </div>
        </Host>
      )
    }

    const open = !!this.open
    return (
      <Host
        role={isNone ? 'listitem' : undefined}
        class={{
          'is-inverted': this.inverted,
          'is-animated': this.animated,
          'is-animating': this.animated && this.isAnimating,
        }}
      >
        <button
          id="toggle"
          part="heading"
          type="button"
          aria-expanded={open ? 'true' : 'false'}
          aria-controls="content"
          onClick={this.handleToggle}
        >
          <span id="label">{this.label}</span>
          {this.groupSelection === 'multiple' && this.selectedCount > 0 && !open && (
            <span id="count">
              <span class="separator">, </span>
              {this.selectedCount} {i18nDsChoiceGroup[this.language].selected}
            </span>
          )}
          <ds-icon id="marker" name="caret-down" aria-hidden="true"></ds-icon>
        </button>
        <div
          id="content"
          hidden={!open}
          // Closed rows leave the tab order and the accessibility tree at once
          inert={!open}
          onTransitionEnd={this.handleTransitionEnd}
          onTransitionCancel={this.handleTransitionEnd}
        >
          <div id="inner">
            <div
              id="rows"
              role={rowsRole}
              aria-labelledby="label"
              aria-multiselectable={this.groupSelection === 'multiple' ? 'true' : undefined}
            >
              <slot onSlotchange={() => this.notifyList()}></slot>
            </div>
          </div>
        </div>
      </Host>
    )
  }
}
