import { Build, Component, Element, h, Host, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { SvgSource, copyScopeClasses, Logger, type LogInstance, hasValue, OneOf, Type } from '@utils'
import { DsComponentInterface } from '@global'
import { type BrandIconColor, type BrandIconSize, BRAND_ICON_SIZES, BRAND_ICON_COLORS } from './brand-icon.interfaces'

/**
 * BrandIcon displays colored brand illustration icons from an SVG file or inline SVG, with size, color and optional tile background.
 *
 * @part inner - The SVG icon element wrapper.
 */
@Component({
  tag: 'ds-brand-icon',
  styleUrl: 'brand-icon.host.scss',
  shadow: true,
})
export class BrandIcon implements DsComponentInterface {
  log!: LogInstance

  @Logger('brand-icon')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  private svgSource = new SvgSource()
  private innerEl?: HTMLElement

  @State() svgContent = ''

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Svg content.
   */
  @Prop()
  @Type('string')
  readonly svg: string = ''

  /**
   * URL of an SVG file to fetch and display.
   */
  @Prop()
  @Type('string')
  readonly src: string = ''

  /**
   * Defines the size of the icon.
   */
  @Prop({ reflect: true })
  @OneOf(BRAND_ICON_SIZES)
  readonly size?: BrandIconSize

  /**
   * The color variant of the icon.
   */
  @Prop()
  @OneOf(BRAND_ICON_COLORS)
  readonly color?: BrandIconColor

  /**
   * If `true` the icon acts as a tile with a background color.
   */
  @Prop()
  @Type('boolean')
  readonly tile: boolean = false

  /**
   * If `true` the icon uses the disabled color. It has no effect on interaction.
   */
  @Prop()
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * If `true` the component gets a invalid red style.
   */
  @Prop()
  @Type('boolean')
  readonly invalid: boolean = false

  /**
   * Accessible label for an icon that carries meaning. When set, the icon is exposed as an image with this name. When empty, the icon is hidden from assistive technology.
   */
  @Prop({ attribute: 'a11y-label' })
  @Type('string')
  readonly a11yLabel?: string

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad(): Promise<void> | void {
    const loaded = this.generateSvgContent()
    // SSR waits so the markup carries the svg; the browser renders at once (host reserves the size) and swaps it in.
    if (Build.isServer) return loaded
  }

  componentWillRender() {
    void this.generateSvgContent()
  }

  componentDidRender() {
    copyScopeClasses(this.innerEl) // scoped SSR: the injected svg would miss every rule
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private generateSvgContent = () => {
    return this.svgSource.update(this.src, this.svg, markup => (this.svgContent = markup))
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const a11yLabel = this.a11yLabel?.trim()
    const hasA11yLabel = hasValue(a11yLabel)

    return (
      <Host
        role={hasA11yLabel ? 'img' : undefined}
        aria-label={hasA11yLabel ? a11yLabel : undefined}
        aria-hidden={hasA11yLabel ? undefined : 'true'}
        class={{
          [`is-${this.color}`]: hasValue(this.color),
          [`is-${this.size}`]: hasValue(this.size),
          'is-tile': this.tile,
          'is-disabled': this.disabled,
          'is-invalid': this.invalid,
        }}
      >
        <div id="inner" part="inner" innerHTML={this.svgContent} ref={el => (this.innerEl = el)}></div>
      </Host>
    )
  }
}
