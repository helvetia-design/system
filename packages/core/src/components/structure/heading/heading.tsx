import { Component, Element, h, Host, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { dsBrowser, Logger, type LogInstance, hasValue, OneOf, Type } from '@utils'
import {
  HEADING_LEVELS,
  HEADING_SPACES,
  HEADING_VISUAL_LEVELS,
  HeadingLevel,
  HeadingSpace,
  HeadingTag,
  HeadingVisualLevel,
} from './heading.interfaces'
import { HEADING_TAG_MAP, HEADING_ORDER, HEADING_SIZES, HeadingSize } from './heading.const'
import { DsComponentInterface } from '@global'

/**
 * Heading renders semantic HTML heading elements (h1–h5, or span/p) with flexible styling options for visual hierarchy independent of markup level.
 *
 * @slot - The heading content.
 * @part heading - The heading element that holds the text — h1 to h5, or span/p when level is span or p.
 */
@Component({
  tag: 'ds-heading',
  styleUrl: 'heading.host.scss',
  shadow: true,
})
export class Heading implements DsComponentInterface {
  log!: LogInstance

  @Logger('heading')
  createLogger(log: LogInstance) {
    this.log = log
  }

  private headingEl?: HTMLElement

  @Element() el!: HTMLStencilElement

  @State() autoFontSize?: HeadingSize

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * The actual heading level used in the HTML markup.
   */
  @Prop({ reflect: true })
  @OneOf(HEADING_LEVELS)
  readonly level: HeadingLevel = 'h1'

  @Watch('level')
  levelChanged() {
    this.updateAutoFontSize()
  }

  /**
   * Make the visual style mimic a specific heading level.
   * This option allows you to make e.g. h1 visually look like h3,
   * but still keep it h1 in the markup.
   */
  @Prop({ reflect: true })
  @OneOf(HEADING_VISUAL_LEVELS)
  readonly visualLevel?: HeadingVisualLevel

  @Watch('visualLevel')
  visualLevelChanged() {
    this.updateAutoFontSize()
  }

  /**
   * Smallest visual level the heading may shrink to so its text stays on one line; it starts at visual-level (or level) and steps down while the text wraps.
   */
  @Prop({ reflect: true })
  @OneOf(HEADING_VISUAL_LEVELS)
  readonly autoLevel?: HeadingVisualLevel

  @Watch('autoLevel')
  autoLevelChanged() {
    this.updateAutoFontSize()
  }

  /**
   * When true, the text will be truncated with a text overflow ellipsis instead of wrapping.
   * Please note that text overflow can only occur in block or inline-block level elements,
   * as these elements require a width to overflow.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly noWrap: boolean = false

  /**
   * If `true` the heading gets displayed slimmer. Only has an effect on the display, h1, h2 and h3 sizes (5xl to xl); lg, md and base look the same.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly subtitle: boolean = false

  /**
   * Defines at which position the heading has spacing.
   */
  @Prop({ reflect: true })
  @OneOf(HEADING_SPACES)
  readonly space?: HeadingSpace

  /**
   * If `true` the color gets inverted for dark backgrounds
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * If `true` adds a text shadow to improve readability on image background
   * */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly shadow: boolean = false

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad(): void {
    this.updateAutoFontSize()
  }

  componentDidRender(): void {
    const autoLevel = this.autoLevel
    if (autoLevel && this.autoFontSize) {
      const rows = this.rows
      if (rows > 1) {
        const minSize = HEADING_SIZES[autoLevel]
        if (minSize !== this.autoFontSize) {
          const nextIndex = HEADING_ORDER.indexOf(this.autoFontSize) + 1
          this.autoFontSize = HEADING_ORDER[nextIndex]
        }
      }
    }
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private updateAutoFontSize() {
    this.autoFontSize = this.fontSize
  }

  private get rows() {
    if (this.headingEl && dsBrowser.hasWindow) {
      const computedStyle = window.getComputedStyle(this.headingEl)
      const lineHeight = parseInt(computedStyle.lineHeight.slice(0, -2), 10)
      const height = this.headingEl.offsetHeight
      return height / lineHeight
    }
    return 1
  }

  private get fontSize(): HeadingSize {
    return HEADING_SIZES[this.visualLevel ? this.visualLevel : this.level]
  }

  private get tag(): HeadingTag {
    return HEADING_TAG_MAP[this.level]
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const Heading = this.tag

    return (
      <Host
        class={{
          [`is-${this.autoFontSize}`]: this.autoFontSize !== undefined,
          'is-inverted': this.inverted,
          'is-subtitle': this.subtitle,
          [`has-space-${this.space}`]: hasValue(this.space),
          'has-no-wrap': this.noWrap,
          'has-shadow': this.shadow,
        }}
      >
        <Heading id="heading" part="heading" ref={(headingEl: any) => (this.headingEl = headingEl)}>
          <slot />
        </Heading>
      </Host>
    )
  }
}
