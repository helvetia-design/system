import { Component, Element, h, Host, Prop } from '@stencil/core'
import { Logger, LogInstance, Type } from '@utils'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'

/**
 * Card subtitle renders secondary text below the card title.
 *
 * @slot - The subtitle text.
 * @part card-subtitle - The card subtitle element.
 */
@Component({
  tag: 'ds-card-subtitle',
  styleUrl: 'card-subtitle.host.scss',
  shadow: true,
})
export class CardSubtitle implements DsComponentInterface {
  log!: LogInstance

  @Logger('card-subtitle')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the card text color becomes white.
   * Not needed inside a primary card, the text follows the card color.
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * If `true` the card text color is bold.
   */
  @Prop()
  @Type('boolean')
  readonly bold: boolean = false

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    return (
      <Host>
        <span
          part="card-subtitle"
          class={{
            'ds-text': true,
            'is-bold': this.bold,
            'is-inverted': this.inverted,
          }}
        >
          <slot></slot>
        </span>
      </Host>
    )
  }
}
