import { Component, Element, h, Host, Method, Prop, State } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface, DsConfigObserver, DsConfigState, defaultConfig, ListenToConfig } from '@global'
import { Logger, type LogInstance, normalizeDeprecatedTShirtSize, hasValue, OneOf, Type } from '@utils'
import {
  BADGE_SIZES,
  BADGE_COLORS,
  BADGE_POSITIONS,
  type BadgeSize,
  type BadgeColor,
  type BadgePosition,
} from './badge.interfaces'

/**
 * Badge displays a small indicator or counter on a child component to highlight notifications, counts, or status information.
 *
 * @slot - The badge content, which can be text or an icon.
 * @part badge - The badge element itself.
 * @part icon - The icon element, if an icon is used.
 */
@Component({
  tag: 'ds-badge',
  styleUrl: 'badge.host.scss',
  shadow: true,
})
export class Badge implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('badge')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() animated = defaultConfig.animated

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Name of the icon to show. If an icon is present, text should be hidden.
   */
  @Prop()
  @Type('string')
  readonly icon: string = ''

  /**
   * Define the size of badge. Small is recommended for tabs.
   */
  @Prop({ reflect: true })
  @OneOf(BADGE_SIZES)
  readonly size?: BadgeSize

  /**
   * Define the color for the badge.
   */
  @Prop({ reflect: true })
  @OneOf(BADGE_COLORS)
  readonly color?: BadgeColor

  /**
   * Defines where the badge is positioned relative to its host, e.g. the top right corner of a card.
   */
  @Prop({ reflect: true })
  @OneOf(BADGE_POSITIONS)
  readonly position?: BadgePosition

  /**
   * If `true` the badge animates with a pulsing effect to draw attention to it.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly pulse: boolean = false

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
    this.animated = state.animated
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const size = normalizeDeprecatedTShirtSize(this.size) || ''

    return (
      <Host
        class={{
          [`is-${this.color}`]: hasValue(this.color),
          [`is-${size}`]: hasValue(this.size),
          'is-pulse': this.pulse && this.animated,
        }}
      >
        <span id="badge" part="badge">
          {size !== 'sm' && hasValue(this.icon) ? <ds-icon part="icon" name={this.icon}></ds-icon> : ''}
          <slot></slot>
        </span>
      </Host>
    )
  }
}
