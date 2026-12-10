import { Component, Element, h, Host, Method, Prop, State, Watch } from '@stencil/core'
import { HTMLStencilElement } from '@stencil/core/internal'
import { DsComponentInterface, defaultConfig, DsConfigState, DsLanguage, ListenToConfig } from '@global'
import { Logger, type LogInstance, normalizeDeprecatedTShirtSize, hasValue, OneOf, Type } from '@utils'
import { BADGE_SIZES, BADGE_COLORS, type BadgeSize, type BadgeColor } from './badge.interfaces'
import { DOT_COLORS, formatBadgeValue, isBadgeDot, needsLabelWarning } from './badge.util'

/**
 * Badge answers "how many / look here": a number, a dot or an icon. Never textual status — use `ds-status-label`.
 *
 * @part badge - The badge element itself.
 * @part icon - The icon element, if an icon is used.
 */
@Component({
  tag: 'ds-badge',
  styleUrl: 'badge.host.scss',
  shadow: true,
})
export class Badge implements DsComponentInterface {
  log!: LogInstance

  @Logger('badge')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() language: DsLanguage = defaultConfig.language

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * The number (or short text) to show. Without `value` and `icon` the badge renders as a dot.
   * Not validated by a decorator: no `@Type` accepts `number | string`; the badge shows whatever it is given.
   */
  @Prop()
  readonly value?: number | string

  /**
   * Highest number shown. A larger number is shown as `${max}+` (99+).
   */
  @Prop()
  @Type('number')
  readonly max: number = 99

  /**
   * Visually hidden accessible text, e.g. "3 unread messages". Reads the real number when it is capped by `max`.
   */
  @Prop()
  @Type('string')
  readonly label: string = ''

  /**
   * Name of the icon to show. Shown at every size.
   */
  @Prop()
  @Type('string')
  readonly icon: string = ''

  /**
   * Define the size of badge. xs 20 / sm 24 / base 32 (default, also the ordered-list step) / lg 48.
   */
  @Prop({ reflect: true })
  @OneOf(BADGE_SIZES)
  readonly size?: BadgeSize

  /**
   * Define the color for the badge. `danger` is the default; `done` renders a check (list step).
   */
  @Prop({ reflect: true })
  @OneOf(BADGE_COLORS)
  readonly color?: BadgeColor

  /**
   * If `true` the badge pulses a few times (max 5 seconds, never with reduced motion) to draw attention to it.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly pulse: boolean = false

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentWillLoad() {
    this.checkLabel()
  }

  /**
   * PROPERTY VALIDATION
   * ─────────────────────────────────────────────────────
   */

  @Watch('value')
  valueChanged() {
    this.checkLabel()
  }

  @Watch('label')
  labelChanged() {
    this.checkLabel()
  }

  private checkLabel() {
    const isListStep = !!this.el.closest('ds-item') && !!this.el.closest<HTMLDsListElement>('ds-list')?.ordered
    if (isBadgeDot(this.value, this.icon, this.color) && !DOT_COLORS.includes(this.color ?? 'danger')) {
      console.warn(
        '[ds-badge] A dot is only allowed in `danger` (default), `primary`, `info` or `success`: other colors give no meaning to a bare dot.',
      )
    }
    if (needsLabelWarning(this.value, this.label, isListStep)) {
      console.warn(
        '[ds-badge] A badge needs a `label` (e.g. "3 unread messages") for screen readers: a number, dot, icon, `done` or `invalid` badge says nothing on its own.',
      )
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
    this.language = state.language
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const size = normalizeDeprecatedTShirtSize(this.size) || ''
    const isDot = isBadgeDot(this.value, this.icon, this.color)
    const text = formatBadgeValue(this.value, this.max, this.language)
    const icon = hasValue(this.icon) ? this.icon : this.color === 'done' && text === '' ? 'check' : ''
    const hasLabel = hasValue(this.label)
    // Dot / icon-only without a label is decorative; with a label the visible part is hidden and the label is read.
    const hideVisible = hasLabel || text === ''

    return (
      <Host
        class={{
          [`is-${this.color}`]: hasValue(this.color),
          [`is-${size}`]: hasValue(this.size),
          'is-dot': isDot,
          'is-pulse': this.pulse,
        }}
      >
        <span id="badge" part="badge" aria-hidden={hideVisible ? 'true' : undefined}>
          {icon !== '' ? <ds-icon part="icon" name={icon} aria-hidden="true"></ds-icon> : ''}
          {text}
        </span>
        {hasLabel ? <span class="sr-only">{this.label}</span> : ''}
      </Host>
    )
  }
}
