import { Component, Element, Event, EventEmitter, h, Host, Prop } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface } from '@global'
import { Logger, type LogInstance, OneOf, Required, Type } from '@utils'
import { CAROUSEL_VARIANTS, CarouselVariant } from '../carousel.interfaces'

/**
 * Carousel Item is a single slide or product tile inside a ds-carousel.
 *
 * @slot - Slide content (image variant) or label text (product variant).
 */
@Component({
  tag: 'ds-carousel-item',
  styleUrl: 'carousel-item.host.scss',
  shadow: true,
})
export class CarouselItem implements DsComponentInterface {
  log!: LogInstance

  @Logger('carousel-item')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  private altWarned = false

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Set by ds-carousel. The carousel variant this item is part of.
   * @internal
   */
  @Prop({ mutable: true })
  @OneOf(CAROUSEL_VARIANTS)
  readonly carouselVariant: CarouselVariant = 'slide'

  /**
   * When `true`, the item renders in navigation mode: the consumer provides an `<a>` in the slot,
   * which is stretched to cover the full tile and acts as the interactive element.
   */
  @Prop()
  @Type('boolean')
  readonly navigation: boolean = false

  /**
   * Set by ds-carousel. 1-based position index.
   * @internal
   */
  @Prop({ mutable: true })
  @Type('number')
  readonly index: number = 0

  /**
   * Set by ds-carousel. Total number of items.
   * @internal
   */
  @Prop({ mutable: true })
  @Type('number')
  readonly count: number = 0

  /**
   * Set by ds-carousel. Translated texts for the slide role description and label.
   * @internal
   */
  @Prop({ mutable: true })
  readonly i18nSlide: { slide: string; slideOf: string } = { slide: 'Slide', slideOf: 'of' }

  /**
   * Unique identifier for this item, matched by the parent ds-carousel `value` prop.
   */
  @Prop({ reflect: true })
  @Required()
  @Type('string')
  readonly name!: string

  /**
   * If `true`, this item is the currently active slide/tile. Set by the parent ds-carousel.
   */
  @Prop({ mutable: true, reflect: true })
  @Type('boolean')
  readonly selected: boolean = false

  /**
   * Image URL displayed in image-variant slides, or brand icon source for product tiles.
   */
  @Prop()
  @Type('string')
  readonly src: string = ''

  /**
   * Alternative text of the image in image-variant slides. Leave empty for decorative images.
   */
  @Prop()
  @Type('string')
  readonly alt?: string

  /**
   * Emitted when the user clicks or presses Enter or Space on a tile item.
   */
  @Event() dsCarouselItemSelect!: EventEmitter<{ name: string }>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentDidRender(): void {
    // ds-carousel sets index together with carouselVariant, so before that the variant is only the default
    if (this.index > 0 && !this.altWarned && this.carouselVariant !== 'tile' && this.src && this.alt === undefined) {
      this.altWarned = true
      console.warn('[ds-carousel-item] `alt` is missing for the image. Set `alt=""` if the image is decorative.')
    }
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private handleClick = () => {
    if (this.carouselVariant === 'tile') {
      this.dsCarouselItemSelect.emit({ name: this.name })
    }
  }

  private handleKeyDown = (ev: KeyboardEvent) => {
    if (ev.target !== this.el) return
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault()
      this.handleClick()
    }
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isTile = this.carouselVariant === 'tile'

    const hostClass = {
      'is-slide': !isTile,
      'is-tile': isTile,
      'is-selected': this.selected,
      'is-navigation': isTile && this.navigation,
    }

    if (isTile) {
      if (this.navigation) {
        return (
          <Host class={hostClass} role="none">
            <slot />
          </Host>
        )
      }

      return (
        <Host
          class={hostClass}
          role="button"
          tabIndex={0}
          aria-pressed={String(this.selected)}
          onClick={this.handleClick}
          onKeyDown={this.handleKeyDown}
        >
          <slot />
        </Host>
      )
    }

    return (
      <Host
        class={hostClass}
        role="group"
        aria-roledescription={this.i18nSlide.slide.toLowerCase()}
        aria-label={
          this.count > 0
            ? `${this.index} ${this.i18nSlide.slideOf} ${this.count}`
            : `${this.i18nSlide.slide} ${this.index}`
        }
      >
        {this.src ? <img src={this.src} alt={this.alt ?? ''} draggable={false} /> : <slot />}
      </Host>
    )
  }
}
