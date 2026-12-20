import { Component, h, Host, Prop, Element, State } from '@stencil/core'
import { Logger, type LogInstance, hasValue, OneOf, Type, watchSubtree } from '@utils'
import {
  CARD_ALIGNMENTS,
  CARD_IMAGE_TEASERS,
  CARD_LABEL_POSITIONS,
  CARD_SPACES,
  CARD_COLORS,
  type CardAlignment,
  type CardImageTeaser,
  type CardSpace,
  type CardColor,
  type CardLabelPosition,
} from './card.interfaces'
import { DsComponentInterface } from '@global'
import { HTMLStencilElement } from '@stencil/core/internal'
import { BUTTON_TARGETS, type ButtonTarget } from '../../actions/button/button.interfaces'

/**
 * Card groups related content together in a contained, visually distinct container with optional header and footer.
 *
 * @slot - The main card content.
 * @slot picture - Image shown above the card, used with image-teaser.
 * @part card - The card container element.
 * @part link - The link stretched over the whole card, only rendered if `href` is set.
 * @slot badge - A `ds-badge`, pinned to the card's top-right corner. Read after the content.
 * @slot label - A `ds-status-label` (e.g. Bestseller) or `ds-tag` on the card's top edge, placed by `labelPosition`. Read before the content.
 * @attachment ds-badge top-right - Optional badge in the `badge` slot, centered on the card's top-right corner.
 * @attachment ds-status-label top-edge - Optional status label or tag in the `label` slot, centered on the card's top edge.
 */
@Component({
  tag: 'ds-card',
  styleUrl: 'card.host.scss',
  shadow: true,
})
export class Card implements DsComponentInterface {
  log!: LogInstance

  @Logger('card')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() titleText = ''

  private stopTitleWatch?: () => void

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the card loses its shadow.
   */
  @Prop()
  @Type('boolean')
  readonly flat: boolean = false

  /**
   * If `true` the card gets a tile look, it has a brand icon on the left
   */
  @Prop()
  @Type('boolean')
  readonly tile: boolean = false

  /**
   * If `true` the card gets a smaller padding.
   */
  @Prop()
  @Type('boolean')
  readonly dense: boolean = false

  /**
   * If `true` the card image is displayed as a teaser, which means
   * it is displayed with a large image.
   */
  @Prop()
  @OneOf(CARD_IMAGE_TEASERS)
  readonly imageTeaser?: CardImageTeaser = undefined

  /**
   * If `true` the card background color becomes blue, like `color="primary"`.
   * DS components inside switch to their inverted look by themselves.
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * If `true` the card has a hover effect. Set `href` as well to make the card a keyboard accessible link.
   */
  @Prop()
  @Type('boolean')
  readonly clickable: boolean = false

  /**
   * If `true` the card gets a light background to indicate a selection.
   */
  @Prop()
  @Type('boolean')
  readonly selected: boolean = false

  /**
   * If `true` the card uses 100% of the available height.
   */
  @Prop()
  @Type('boolean')
  readonly fullheight: boolean = false

  /**
   * Defines the text alignment of the card content.
   */
  @Prop()
  @OneOf(CARD_ALIGNMENTS)
  readonly align?: CardAlignment

  /**
   * Defines the space of the card content.
   */
  @Prop()
  @OneOf(CARD_SPACES)
  readonly space?: CardSpace

  /**
   * Where the `label` slot sits on the card's top edge.
   */
  @Prop()
  @OneOf(CARD_LABEL_POSITIONS)
  readonly labelPosition: CardLabelPosition = 'left'

  /**
   * Defines the color of the card.
   */
  @Prop()
  @OneOf(CARD_COLORS)
  readonly color?: CardColor

  /**
   * Specifies the URL of the page the card links to. A link is stretched over the whole card,
   * so the card becomes focusable and operable by keyboard.
   */
  @Prop()
  @Type('string')
  readonly href: string = ''

  /**
   * Specifies where to display the linked URL.
   * Only applies when an `href` is provided.
   */
  @Prop()
  @OneOf(BUTTON_TARGETS)
  readonly target?: ButtonTarget

  /**
   * Specifies the relationship of the target object to the link object.
   * The value is a space-separated list of [link types](https://developer.mozilla.org/en-US/docs/Web/HTML/Link_types).
   */
  @Prop()
  @Type('string')
  readonly rel: string = ''

  /**
   * Accessible name of the card link. Defaults to the text of the `ds-card-title`.
   * Only applies when an `href` is provided.
   */
  @Prop({ attribute: 'a11y-label' })
  @Type('string')
  readonly a11yLabel: string = ''

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback(): void {
    this.readTitleText()
    // Slotted text changes fire no slotchange, so the link name copy needs an observer.
    this.stopTitleWatch = watchSubtree(this.el, [], () => this.readTitleText(), { characterData: true })
  }

  componentDidLoad(): void {
    if (hasValue(this.href) && !this.linkLabel) {
      console.warn('[ds-card] The card link has no accessible name. Add a `ds-card-title` or set `a11yLabel`.')
    }
  }

  disconnectedCallback(): void {
    this.stopTitleWatch?.()
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private readTitleText(): void {
    this.titleText = this.el.querySelector('ds-card-title')?.textContent?.trim() ?? ''
  }

  private get linkLabel(): string | undefined {
    return this.a11yLabel || this.titleText || undefined
  }

  private get colorTypeClass(): string {
    if (this.inverted) return 'primary'
    return this.color && CARD_COLORS.includes(this.color) ? this.color : ''
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isImageTeaser = this.imageTeaser !== undefined && this.imageTeaser !== null
    const hasLink = hasValue(this.href)

    return (
      <Host
        class={{
          [`is-image-teaser`]: isImageTeaser,
          [`is-image-teaser-${this.imageTeaser}`]: isImageTeaser,
          [`is-dense`]: this.dense,
          [`is-${this.colorTypeClass}`]: hasValue(this.colorTypeClass),
          [`has-space-${this.space}`]: hasValue(this.space),
          [`is-fullheight`]: this.fullheight,
          [`is-flat`]: !!this.flat,
          [`is-tile`]: !!this.tile,
          [`is-clickable`]: !!this.clickable || hasLink,
          [`has-link`]: hasLink,
          [`is-selected`]: !!this.selected,
        }}
      >
        <slot name="picture"></slot>
        <article
          id="card"
          part="card"
          class={{
            [`is-fullheight`]: this.fullheight,
            [`align-${this.align}`]: hasValue(this.align),
            [`label-${this.labelPosition}`]: hasValue(this.labelPosition),
          }}
        >
          <slot name="label"></slot>
          <slot></slot>
          <slot name="badge"></slot>
        </article>
        {hasLink && (
          <a
            id="link"
            part="link"
            href={this.href}
            target={this.target}
            rel={this.rel || undefined}
            aria-label={this.linkLabel}
          ></a>
        )}
      </Host>
    )
  }
}
