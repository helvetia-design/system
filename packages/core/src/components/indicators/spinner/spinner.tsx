import { Component, Element, h, Host, Method, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import type { AnimationItem } from 'lottie-web/build/player/lottie_light_html'
import { raf, rOnLoad, Logger, type LogInstance, hasValue, OneOf, Type } from '@utils'
import {
  DsConfigObserver,
  DsConfigState,
  DsLanguage,
  DsRegion,
  defaultConfig,
  ListenToConfig,
  DsComponentInterface,
} from '@global'
import {
  SPINNER_LABEL_POSITIONS,
  SPINNER_SIZES,
  SPINNER_VARIATIONS,
  SpinnerLabelPosition,
  SpinnerSize,
  SpinnerVariation,
} from './spinner.interfaces'
import { DsComponentSpinnerLogoColorInverted, DsComponentSpinnerLogoColorPrimary } from '@helvetia-design/tokens'
import { i18nDsSpinner } from './spinner.i18n'

type SpinnerAnimationFunction = (el: HTMLElement, color: string) => AnimationItem

/**
 * Spinner displays an animated loading indicator as a logo or a circle, in two sizes, with an optional label.
 *
 * @part inner - The spinner animation container element.
 * @part label - The visible label rendered next to the spinner.
 */
@Component({
  tag: 'ds-spinner',
  styleUrl: 'spinner.host.scss',
  shadow: true,
})
export class Spinner implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('spinner')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() animated = defaultConfig.animated
  @State() language: DsLanguage = defaultConfig.language
  @State() region: DsRegion = defaultConfig.region
  @State() logoEnabled = true

  private animationItem?: AnimationItem
  private animationFunction?: SpinnerAnimationFunction
  private currentRaf: number | undefined
  private innerEl: HTMLDivElement | undefined
  private visibilityObserver: IntersectionObserver | undefined

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the component will not add the spinner animation svg
   */
  @Prop()
  @Type('boolean')
  readonly deactivated: boolean = false
  @Watch('deactivated')
  deactivatedChanged() {
    if (this.deactivated) {
      this.destroy()
    } else {
      this.animate()
    }
  }

  /**
   * If `true` the component can be used on dark background
   */
  @Prop()
  @Type('boolean')
  readonly inverted: boolean = false
  @Watch('inverted')
  invertedChanged() {
    this.animate()
  }

  /**
   * Defines the size of the spinner. If `sm` the spinner is smaller.
   */
  @Prop()
  @OneOf(SPINNER_SIZES)
  readonly size?: SpinnerSize

  /**
   * Visible label rendered next to the spinner. When omitted a translated aria-label is applied automatically.
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * Position of the visible label relative to the spinner animation.
   */
  @Prop()
  @OneOf(SPINNER_LABEL_POSITIONS)
  readonly labelPosition: SpinnerLabelPosition = 'right'

  /**
   * Defines the look of the spinner. `logo` falls back to `circle` for brands that disable the logo
   * (`--ds-spinner-logo-enabled: 0`), even when set explicitly.
   */
  @Prop()
  @OneOf(SPINNER_VARIATIONS)
  readonly variation: SpinnerVariation = 'logo'
  @Watch('variation')
  variationChanged() {
    if (this.effectiveVariation === 'circle') {
      this.destroy()
    } else {
      this.animate()
    }
  }

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad() {
    this.syncLogoEnabled()
  }

  componentDidLoad() {
    // re-read: brand CSS may have loaded after first render
    this.syncLogoEnabled()
    if (this.effectiveVariation === 'logo') {
      this.animate()
    } else {
      this.destroy()
    }
  }

  disconnectedCallback() {
    if (!this.el.isConnected) {
      this.destroy()
    }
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
    const wasAnimated = this.animated
    this.animated = state.animated
    this.language = state.language
    this.region = state.region
    if (state.animated === false) {
      this.destroy()
    } else if (!wasAnimated && this.innerEl) {
      this.animate()
    }
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private animate = async () => {
    this.syncLogoEnabled()
    if (!this.animated || this.effectiveVariation === 'circle' || this.deactivated) {
      this.destroy()
      return
    }

    try {
      await this.load()
    } catch (error) {
      console.error('[ds-spinner] Failed to load the spinner animation.', error)
      return
    }

    if (!this.animated) {
      return
    }

    if (this.currentRaf !== undefined) {
      cancelAnimationFrame(this.currentRaf)
    }

    if (this.shouldAnimate()) {
      this.destroy()
      this.currentRaf = raf(async () => {
        this.currentRaf = undefined
        // the element may have been removed while the animation module was loading
        if (this.animated && this.animationFunction && this.innerEl && this.el.isConnected) {
          this.animationItem = this.animationFunction(this.innerEl, this.getColor())
          this.observeVisibility()
          if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            // shortcut: read once on start, no live listener; slowed not stopped so it still reads as loading
            this.animationItem.setSpeed(0.25)
          }
        }
      })
    }
  }

  private destroy = () => {
    if (this.currentRaf !== undefined) {
      cancelAnimationFrame(this.currentRaf)
      this.currentRaf = undefined
    }
    this.visibilityObserver?.disconnect()
    this.visibilityObserver = undefined
    this.animationItem?.destroy()
    this.animationItem = undefined
    // the circle svg is rendered by Stencil, only lottie's markup is cleared by hand
    if (this.innerEl && this.effectiveVariation !== 'circle') {
      this.innerEl.innerHTML = ''
    }
  }

  private observeVisibility() {
    if (typeof IntersectionObserver === 'undefined') {
      return
    }

    this.visibilityObserver = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1]
      if (entry.isIntersecting) {
        this.animationItem?.play()
      } else {
        this.animationItem?.pause()
      }
    })
    this.visibilityObserver.observe(this.el)
  }

  private shouldAnimate = () => {
    if (this.effectiveVariation !== 'logo') {
      return false
    }

    if (typeof window === 'undefined') {
      return false
    }

    if (this.animationFunction === undefined) {
      return false
    }

    return !this.deactivated
  }

  private load = async (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (this.animationFunction) {
        return resolve()
      } else {
        rOnLoad(async () => {
          import('./spinner.animation')
            .then(module => {
              this.animationFunction = module.animate
              resolve()
            })
            .catch(reject)
        })
      }
    })
  }

  private get effectiveVariation(): SpinnerVariation {
    return this.logoEnabled ? this.variation : 'circle'
  }

  // shortcut: re-read on load and before each animate(), a live data-theme switch while mounted is not caught; upgrade if brands become switchable live
  private syncLogoEnabled() {
    // missing/empty (SSR, no token CSS) means enabled
    const enabled = this.readStyle('--ds-spinner-logo-enabled') !== '0'
    if (enabled !== this.logoEnabled) {
      this.logoEnabled = enabled
    }
  }

  private readStyle(property: string): string {
    try {
      return this.el ? getComputedStyle(this.el).getPropertyValue(property).trim() : ''
    } catch {
      // e.g. getComputedStyle is not available
      return ''
    }
  }

  private getColor(): string {
    // Resolves the --spinner-logo-color override, then the inverted look (explicit or from a dark surface), then the token
    // shortcut: color read on animate, a spinner moved into a surface while running keeps its color; upgrade if that case appears
    const resolved = this.readStyle('--_spinner-logo-color')
    if (resolved) {
      return resolved
    }

    // No component styles yet: resolve the logo color token directly
    const tokenColor = this.readStyle(
      this.inverted ? '--ds-spinner-logo-color-inverted' : '--ds-spinner-logo-color-primary',
    )
    if (tokenColor) {
      return tokenColor
    }

    // token CSS not loaded: use the generated token values
    return this.inverted ? DsComponentSpinnerLogoColorInverted : DsComponentSpinnerLogoColorPrimary
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const ariaLabel = this.label || i18nDsSpinner[this.language].loading

    return (
      <Host
        role="progressbar"
        aria-label={ariaLabel}
        class={{
          'is-animated': this.animated,
          'is-circle': this.effectiveVariation === 'circle',
          'is-sm': this.size === 'sm',
          'is-inverted': this.inverted,
          'is-label-right': hasValue(this.label) && this.labelPosition === 'right',
          'is-label-bottom': hasValue(this.label) && this.labelPosition === 'bottom',
        }}
      >
        <div>
          {/* key: remount when switching variation so lottie's svg never leaks into the circle */}
          <div id="inner" part="inner" aria-hidden="true" key={this.effectiveVariation} ref={el => (this.innerEl = el)}>
            {this.effectiveVariation === 'circle' && (
              <svg aria-hidden="true" focusable="false">
                <circle class="track" cx="50%" cy="50%" />
                <circle class="progress" cx="50%" cy="50%" pathLength="100" />
              </svg>
            )}
          </div>
        </div>
        {hasValue(this.label) && (
          <span class="label" part="label">
            {this.label}
          </span>
        )}
      </Host>
    )
  }
}
