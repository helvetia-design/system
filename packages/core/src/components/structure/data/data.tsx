import { Component, Element, h, Host, Prop, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import { byTagName, directChildren, Logger, type LogInstance, Type } from '@utils'

/**
 * Data displays a list of label-value pairs in a organized, accessible format.
 * Supports vertical and horizontal layouts with dividers always shown in vertical layout.
 *
 * @slot - The content of the data list (typically ds-data-item elements).
 */
@Component({
  tag: 'ds-data',
  styleUrl: 'data.host.scss',
  shadow: true,
})
export class Data implements DsComponentInterface {
  log!: LogInstance

  @Logger('data')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the data list is horizontal instead of vertical.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly horizontal: boolean = false

  @Watch('horizontal')
  horizontalChanged() {
    this.syncItems()
  }

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentDidLoad() {
    this.syncItems()
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleSlotChange = () => this.syncItems()

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * Marks the direct ds-data-item children as stacked while horizontal.
   * `:host-context()` is not supported in Firefox/Safari, so the item cannot detect this itself.
   * Uses `directChildren` instead of `:scope > ds-data-item`, because Stencil's SSR
   * mock-doc does not support `:scope`.
   */
  private syncItems = () => {
    directChildren(this.el, byTagName('DS-DATA-ITEM')).forEach(item => {
      item.classList.toggle('is-stacked', this.horizontal)
    })
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    return (
      <Host
        class={{
          'is-horizontal': this.horizontal,
        }}
      >
        <div class="data-container">
          <slot onSlotchange={this.handleSlotChange}></slot>
        </div>
      </Host>
    )
  }
}
