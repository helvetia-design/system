import { Component, Element, h, Host, Prop, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { Logger, type LogInstance, hasValue, OneOf } from '@utils'
import { DsComponentInterface } from '@global'
import {
  directionClasses,
  LAYOUT_DIRECTION,
  resolveAlignClass,
  STACK_ALIGNMENTS,
  STACK_LAYOUTS,
  warnDeprecatedProp,
  StackAlignment,
  StackDirection,
  StackLayout,
} from '../stack/stack.interfaces'
import {
  ContentAlignment,
  ContentTextAlignment,
  ContentSpace,
  CONTENT_DIRECTIONS,
  CONTENT_ALIGNMENTS,
  CONTENT_SPACES,
} from './content.interfaces'

/**
 * Content arranges content with flexible layout, alignment, and spacing options for structural layouts.
 *
 * @slot - The content children (text, images, other elements).
 * @part content - The content container element.
 */
@Component({
  tag: 'ds-content',
  styleUrl: './content.host.scss',
})
export class Content implements DsComponentInterface {
  log!: LogInstance

  @Element() el!: HTMLStencilElement

  @Logger('content')
  createLogger(log: LogInstance) {
    this.log = log
  }

  /**
   * PUBLIC PROPERTY API
   * ------------------------------------------------------
   */

  /**
   * @deprecated Use direction instead. Removed in 1.0.0.
   */
  @Prop()
  @OneOf(STACK_LAYOUTS)
  readonly layout?: StackLayout

  /**
   * Defines the direction of the child elements. Default is column.
   */
  @Prop()
  @OneOf(CONTENT_DIRECTIONS)
  readonly direction?: StackDirection

  /**
   * Defines the positioning like center, end or
   * default to start.
   */
  @Prop()
  @OneOf(CONTENT_ALIGNMENTS)
  readonly align?: ContentAlignment

  /**
   * Defines the text positioning like center, right or
   * default to left.
   */
  @Prop()
  @OneOf(CONTENT_ALIGNMENTS)
  readonly textAlign?: ContentTextAlignment

  /**
   * Defines the space between the child elements. Default is 2xs.
   */
  @Prop()
  @OneOf(CONTENT_SPACES)
  readonly space: ContentSpace = '2xs'

  /**
   * @internal
   * @deprecated Use align instead. Removed in 1.0.0.
   */
  @Prop()
  @OneOf(STACK_ALIGNMENTS)
  readonly alignment?: StackAlignment

  private warnedDeprecations = new Set<string>()

  @Watch('layout')
  layoutChanged() {
    if (this.layout) warnDeprecatedProp(this.warnedDeprecations, 'ds-content', 'layout', 'direction')
  }

  @Watch('alignment')
  alignmentChanged() {
    if (this.alignment) warnDeprecatedProp(this.warnedDeprecations, 'ds-content', 'alignment', 'align')
  }

  /**
   * LIFECYCLE
   * ------------------------------------------------------
   */

  componentWillLoad() {
    this.layoutChanged()
    this.alignmentChanged()
  }

  /**
   * RENDER
   * ------------------------------------------------------
   */

  render() {
    const alignClass = resolveAlignClass(this.align, this.alignment)
    const direction = (this.layout && LAYOUT_DIRECTION[this.layout]) || this.direction

    return (
      <Host
        class={{
          'ds-stack-content': true,
          ...directionClasses(direction),
          ...(alignClass && { [alignClass]: true }),
          [`text-${this.textAlign}`]: hasValue(this.textAlign),
          [`has-space-${this.space}`]: hasValue(this.space),
        }}
      >
        <slot></slot>
      </Host>
    )
  }
}
