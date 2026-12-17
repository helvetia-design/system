import { Component, Element, h, Host, Prop, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import { Logger, type LogInstance, OneOf, Required, Type } from '@utils'
import { CHOICE_LIST_SELECTIONS, type ChoiceListSelection } from '../choice-list.interfaces'

/**
 * Choice group sets a heading above a run of `ds-choice-item` rows inside a `ds-choice-list`.
 * The list sets its role and passes the selection mode and color scheme.
 *
 * @slot - The `ds-choice-item` rows of the group.
 * @part heading - The heading text.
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

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private notifyList() {
    this.el.dispatchEvent(new CustomEvent('dsChoiceGroupSync', { bubbles: true }))
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isNone = this.groupSelection === 'none'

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
}
