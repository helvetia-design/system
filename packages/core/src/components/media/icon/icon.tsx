import { Component, Element, h, Host, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import camelCase from 'lodash/camelCase'
import upperFirst from 'lodash/upperFirst'
import {
  sanitizeSvg,
  fetchSvg,
  copyScopeClasses,
  normalizeDeprecatedTShirtSize,
  Logger,
  type LogInstance,
  hasValue,
  OneOf,
  Type,
} from '@utils'
import { DsComponentInterface } from '@global'
import { DsConfigObserver, DsConfigState, DsIcons, defaultConfig, ListenToConfig } from '@global'
import { ICON_COLORS, ICON_SIZES, type IconColor, type IconSize } from './icon.interfaces'

/**
 * Icon displays SVG icons with customizable color, size and rotation.
 *
 * @part inner - The SVG icon element wrapper.
 */
@Component({
  tag: 'ds-icon',
  styleUrl: 'icon.host.scss',
  shadow: true,
})
export class Icon implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('icon')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  private _fetchedSrc = ''
  private _srcSvg = ''
  private innerEl?: HTMLElement

  @State() icons: DsIcons = defaultConfig.icons
  @State() svgContent = ''

  /**
   * PUBLIC API
   * ------------------------------------------------------
   */

  /**
   * Name of the baloise icon.
   */
  @Prop({ reflect: true })
  @Type('string')
  readonly name: string = ''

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
  @OneOf(ICON_SIZES)
  readonly size?: IconSize

  /**
   * The theme type of the button.
   */
  @Prop()
  @OneOf(ICON_COLORS)
  readonly color?: IconColor

  /**
   * If `true` the icon has display inline style
   */
  @Prop()
  @Type('boolean')
  readonly inline: boolean = false

  /**
   * If `true` the icon is inverted
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * If `true`, rotates the icon — the angle depends on `name`: 225deg for `plus` (turns it into
   * an "×"), 180deg for `caret-down`/`caret-up`. Has no visual effect for any other icon name.
   */
  @Prop()
  @Type('boolean')
  readonly turn: boolean = false

  /**
   * If `true` adds a box shadow to improve readability on image background
   * */
  @Prop()
  @Type('boolean')
  readonly shadow: boolean = false

  /**
   * If `true`, the element is not mutable, focusable, or even submitted with the form. The user can neither edit nor focus on the control, nor its form control descendants.
   */
  @Prop()
  @Type('boolean')
  readonly disabled: boolean = false

  /**
   * If `true` the component gets a invalid red style. On dark backgrounds, combine it with `inverted` for a danger color readable there.
   */
  @Prop()
  @Type('boolean')
  readonly invalid: boolean = false

  /**
   * LIFE CYCLE
   * ------------------------------------------------------
   */

  connectedCallback() {
    // generateSvgContent is async; for src-based icons the first render shows nothing
    // while the fetch is in flight. The @State update triggers a follow-up render.
    this.generateSvgContent(this.name)
  }

  async componentWillRender(): Promise<void> {
    await this.generateSvgContent(this.name)
  }

  componentDidRender() {
    copyScopeClasses(this.innerEl) // scoped SSR: the injected svg would miss every rule
  }

  /**
   * LISTENERS
   * ------------------------------------------------------
   */

  /**
   * @internal define config for the component
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.icons = state.icons
    await this.generateSvgContent(this.name)
  }

  /**
   * PRIVATE METHODS
   * ------------------------------------------------------
   */

  private generateSvgContent = async (iconName: string | undefined) => {
    const hasIcons = Object.keys(this.icons).length > 0

    if (hasIcons && iconName && iconName.length > 0) {
      const icon: string | undefined = this.icons[`Icon${upperFirst(camelCase(iconName))}`]
      if (icon) {
        if (icon !== this.svgContent) {
          this.svgContent = icon
        }
        return
      } else {
        console.error(
          `Icon "${iconName}" not found in design system configuration.`,
          '\n\nCheck out the documentation on how to import icons during initialization.',
          '\nhttps://helvetia-design.vercel.app/?path=/docs/components-data-display-icon--documentation&globals=framework:angular#import-during-initialization',
        )
      }
    }

    if (this.src) {
      if (this.src === this._fetchedSrc) {
        this.svgContent = this._srcSvg
        return
      }
      const requested = this.src
      this._fetchedSrc = requested
      const content = await fetchSvg(requested)
      if (this.src !== requested) {
        return
      }
      this._srcSvg = content
      this.svgContent = content
      return
    }

    this._fetchedSrc = ''
    this._srcSvg = ''

    if (this.svg) {
      const sanitized = sanitizeSvg(this.svg)
      if (sanitized !== this.svgContent) {
        this.svgContent = sanitized
      }
      return
    }

    this.svgContent = ''
  }

  /**
   * RENDER
   * ------------------------------------------------------
   */

  render() {
    const size = normalizeDeprecatedTShirtSize(this.size) || ''

    return (
      <Host
        aria-hidden="true"
        class={{
          'is-filled': !this.svg && !this.src,
          [`is-${this.color}`]: hasValue(this.color),
          [`is-${size}`]: hasValue(this.size),
          [`turn-${this.name}`]: this.turn,
          'is-inverted': this.inverted,
          'is-inline': this.inline,
          'has-shadow': this.shadow,
          'is-disabled': this.disabled,
          'is-invalid': this.invalid,
        }}
      >
        <div id="inner" part="inner" innerHTML={this.svgContent} ref={el => (this.innerEl = el)}></div>
      </Host>
    )
  }
}
