import { Component, Element, h, Host, Prop, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import { Logger, type LogInstance, OneOf, resolveContainer, warnDeprecatedContainer } from '@utils'
import { SHEET_CONTAINER_SIZES, SheetContainerSize } from './sheet.interfaces'

/**
 * Sheet displays a fixed panel anchored to the bottom of the viewport.
 * Use it to surface persistent actions or contextual information without
 * blocking the main content.
 *
 * @slot - The sheet content.
 */
@Component({
  tag: 'ds-sheet',
  styleUrl: 'sheet.host.scss',
  shadow: true,
})
export class Sheet implements DsComponentInterface {
  log!: LogInstance

  @Logger('sheet')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Defines the content width of the sheet. Leave unset or use `'page'` for the default width,
   * `'full'` for full width, or `'narrow'` for a narrow layout.
   * The values `'fluid'` and `'compact'` are deprecated, use `'full'` and `'narrow'`. Removed in next major.
   */
  @Prop()
  @OneOf(SHEET_CONTAINER_SIZES)
  readonly containerSize?: SheetContainerSize

  @Watch('containerSize')
  containerSizeChanged(value?: string) {
    warnDeprecatedContainer(this.el, 'ds-sheet', value)
  }

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad(): void {
    warnDeprecatedContainer(this.el, 'ds-sheet', this.containerSize)
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    return (
      <Host>
        <div
          class={{
            'ds-container': true,
            [`is-${resolveContainer(this.containerSize)}`]: !!this.containerSize,
          }}
        >
          <slot />
        </div>
      </Host>
    )
  }
}
