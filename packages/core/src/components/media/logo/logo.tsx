import { Component, Element, h, Host, Method, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import type { AnimationItem } from 'lottie-web/build/player/lottie_light_html'
import {
  DsComponentLogoColorInverted,
  DsComponentLogoColorPrimary,
  DsComponentLogoSizeBaseDesktop,
  DsComponentLogoSizeBaseMobile,
  DsComponentLogoSizeLgDesktop,
  DsComponentLogoSizeLgMobile,
  DsComponentLogoSizeSmDesktop,
  DsComponentLogoSizeSmMobile,
} from '@helvetia-design/tokens'
import {
  DsBreakpointObserver,
  DsBreakpoints,
  dsBreakpoints,
  ListenToBreakpoints,
  rOnLoad,
  hasValue,
  Logger,
  type LogInstance,
  OneOf,
  Type,
  inheritAttributes,
} from '@utils'
import { DsComponentInterface, DsConfigObserver, DsConfigState, ListenToConfig } from '@global'
import { LogoBaloise, LogoHelvetia } from './logo.icons'
import { LOGO_BRANDS, LOGO_SIZES, LogoBrand, LogoSize } from './logo.interfaces'

type LogoAnimationFunction = (el: HTMLElement, color: string, loop?: boolean) => AnimationItem

let animationModule: Promise<typeof import('./logo.animation')> | undefined

const loadAnimationModule = () => {
  if (!animationModule) {
    animationModule = import('./logo.animation').catch(error => {
      animationModule = undefined
      throw error
    })
  }
  return animationModule
}

type AnimationBuild = { key: string; element: HTMLDivElement }

/**
 * Logo displays animated Baloise or Helvetia brand logos with customizable size, responsive sizing, and an inverted variant for dark backgrounds.
 *
 * @part animated - The animated logo container element.
 */
@Component({
  tag: 'ds-logo',
  styleUrl: 'logo.host.scss',
  shadow: true,
})
export class Logo implements DsComponentInterface, DsBreakpointObserver, DsConfigObserver {
  log!: LogInstance

  @Logger('logo')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() isTouch = dsBreakpoints.isTouch
  @State() doesConfigAllowAnimation = true
  @State() configBrand: LogoBrand = 'helvetia'

  private animationItem?: AnimationItem
  private animatedLogoElement!: HTMLDivElement
  private animationFunction?: LogoAnimationFunction
  private hostAriaLabel?: string
  private lastBuild?: AnimationBuild

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Defines if the animation should be active
   */
  @Prop()
  @Type('boolean')
  readonly animated: boolean = false
  @Watch('animated')
  animatedChanged() {
    if (!this.isAnimated) {
      this.destroyAnimation()
    }
  }

  /**
   * Defines the brand of the logo. Default is 'helvetia'.
   */
  @Prop()
  @OneOf(LOGO_BRANDS)
  readonly brand?: LogoBrand

  /**
   * If `true` the logo is shown on a dark background.
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false

  /**
   * Size of the logo svg
   */
  @Prop()
  @OneOf(LOGO_SIZES)
  readonly size?: LogoSize

  /**
   * Accessible label for the logo. Defaults to an `aria-label` set on the host, then to the brand name.
   */
  @Prop({ attribute: 'a11y-label' })
  @Type('string')
  readonly a11yLabel?: string

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  connectedCallback() {
    this.animatedChanged()
  }

  componentWillLoad() {
    this.hostAriaLabel = inheritAttributes(this.el, ['aria-label'])['aria-label']
  }

  componentDidUpdate() {
    if (this.hasAnimationInputChanged()) {
      void this.resetAnimation()
    }
  }

  componentDidLoad() {
    void this.resetAnimation()
  }

  disconnectedCallback() {
    if (this.el && !this.el.isConnected) {
      this.destroyAnimation()
      this.lastBuild = undefined
    }
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @ListenToBreakpoints()
  listenToBreakpoint(breakpoints: DsBreakpoints): void {
    this.isTouch = breakpoints.touch
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * @internal define config for the component
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.doesConfigAllowAnimation = state.animated
    this.configBrand = state.brand
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private get isAnimated() {
    return this.doesConfigAllowAnimation && this.animated
  }

  private get animationKey() {
    return `${this.animated}|${this.doesConfigAllowAnimation}|${this.getColor()}`
  }

  private hasAnimationInputChanged() {
    return this.lastBuild?.key !== this.animationKey || this.lastBuild.element !== this.animatedLogoElement
  }

  private async resetAnimation() {
    this.destroyAnimation()
    const build = { key: this.animationKey, element: this.animatedLogoElement }
    this.lastBuild = build
    if (!this.isAnimated) {
      return
    }

    try {
      await this.loadAnimation()
    } catch (error) {
      this.log('failed to load the logo animation', error)
      return
    }

    if (this.lastBuild !== build || !this.isAnimated || !this.el.isConnected || !this.animationFunction) {
      return
    }
    this.destroyAnimation()
    this.animationItem = this.animationFunction(this.animatedLogoElement, this.getColor(), false)
  }

  private loadAnimation(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.animationFunction) {
        return resolve()
      } else {
        rOnLoad(() => {
          loadAnimationModule()
            .then(module => {
              this.animationFunction = module.animate
              resolve()
            })
            .catch(reject)
        })
      }
    })
  }

  private destroyAnimation() {
    this.animationItem?.destroy()
    this.animationItem = undefined
    if (this.animatedLogoElement) {
      this.animatedLogoElement.innerHTML = ''
    }
  }

  private getColor() {
    return this.inverted ? DsComponentLogoColorInverted : DsComponentLogoColorPrimary
  }

  private getHeight() {
    if (this.size === 'sm') {
      return this.isTouch ? DsComponentLogoSizeSmMobile : DsComponentLogoSizeSmDesktop
    }

    if (this.size === 'lg') {
      return this.isTouch ? DsComponentLogoSizeLgMobile : DsComponentLogoSizeLgDesktop
    }

    return this.isTouch ? DsComponentLogoSizeBaseMobile : DsComponentLogoSizeBaseDesktop
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const isHelvetia = this.brand === 'helvetia' || (!hasValue(this.brand) && this.configBrand === 'helvetia')
    const LogoElement = isHelvetia ? (
      <LogoHelvetia onlyText={this.isAnimated} height={this.getHeight()} />
    ) : (
      <LogoBaloise onlyText={this.isAnimated} height={this.getHeight()} />
    )

    return (
      <Host
        role="img"
        aria-label={this.a11yLabel || this.hostAriaLabel || (isHelvetia ? 'Helvetia' : 'Baloise')}
        class={{
          'is-animated': this.isAnimated,
          'is-inverted': this.inverted,
          'is-sm': this.size === 'sm',
          'is-lg': this.size === 'lg',
        }}
      >
        <div
          id="animated"
          part="animated"
          ref={el => (this.animatedLogoElement = el as HTMLDivElement)}
          aria-hidden="true"
          style={{
            display: this.isAnimated ? 'block' : 'none',
            width: this.getHeight() + 'px',
            height: this.getHeight() + 'px',
          }}
        ></div>
        {LogoElement}
      </Host>
    )
  }
}
