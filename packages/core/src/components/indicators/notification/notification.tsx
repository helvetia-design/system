import { Element, Component, Method, h, Host, Prop, Event, EventEmitter, State } from '@stencil/core'
import { stopEventBubbling, Logger, type LogInstance, byTagName, directChildren, hasValue, OneOf, Type } from '@utils'
import {
  NOTIFICATION_COLORS,
  NOTIFICATION_SIZES,
  NotificationCloseClickDetail,
  NotificationColor,
  NotificationSize,
} from './notification.interfaces'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  ListenToConfig,
  defaultConfig,
  type DsLanguage,
} from '@global'
import { alertState, ALERT_STATE_ICONS } from '../../overlays/alert/alert-state'
import { i18nDsAlertState } from '../../overlays/alert/alert-state.i18n'
import { HEADING_TAGS, HeadingTag } from '../../structure/heading/heading.interfaces'
import { HTMLStencilElement } from '@stencil/core/internal'

/**
 * Notification presents inline feedback messages for success, warning, error, or informational states with optional close action.
 *
 * @slot - The notification message content.
 * @part section - The notification surface: background, border, padding and the status icon.
 * @part close - The close button, rendered when `closable` is set.
 * @part heading - The heading text, rendered when `heading` is set.
 * @part content - The message content from the default slot.
 */
@Component({
  tag: 'ds-notification',
  styleUrl: 'notification.host.scss',
  shadow: true,
})
export class Notification implements DsComponentInterface, DsConfigObserver {
  log!: LogInstance

  @Logger('notification')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() didLoad = false

  @State() hasBrandIcon = false

  @State() language: DsLanguage = defaultConfig.language

  private timer!: NodeJS.Timeout

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * If `true` the notification will be displayed as an alert, otherwise as a status message.
   */
  @Prop()
  @Type('boolean')
  readonly alert: boolean = false

  /**
   * If `true` the notification can be closed by the user.
   */
  @Prop()
  @Type('boolean')
  readonly closable: boolean = false

  /**
   * @internal Handler for on close event
   */
  @Prop() readonly closeHandler: () => void = () => void 0

  /**
   * Defines the color of the element
   */
  @Prop()
  @OneOf(NOTIFICATION_COLORS)
  readonly color?: NotificationColor

  /**
   * Defines the heading element of the notification. Changes the semantics only, never the visual size. Use `span` or `p` for a non-heading.
   */
  @Prop()
  @OneOf(HEADING_TAGS)
  readonly headingLevel: HeadingTag = 'h2'

  /**
   * Defines the heading of the notification.
   */
  @Prop()
  @Type('string')
  readonly heading: string = ''

  /**
   * If `true` there will be no icon provided
   */
  @Prop()
  @Type('boolean')
  readonly noIcon: boolean = false

  /**
   * Defines the size of the notification. Unset is the base size; `sm` reduces the padding.
   */
  @Prop()
  @OneOf(NOTIFICATION_SIZES)
  readonly size?: NotificationSize

  /**
   * Emitted when the close button got clicked.
   */
  @Event() dsCloseClick!: EventEmitter<NotificationCloseClickDetail>

  /**
   * Emitted when the component has loaded.
   */
  @Event() dsDidLoad!: EventEmitter<void>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentDidLoad(): void {
    this.updateHasBrandIcon()
    this.didLoad = true
    this.dsDidLoad.emit()
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * Closes this notification
   */
  @Method()
  async close(): Promise<void> {
    this.dsCloseClick.emit()
    this.closeHandler()
  }

  /**
   * @internal define config for the component
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.language = state.language
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private updateHasBrandIcon = (): void => {
    this.hasBrandIcon = directChildren(this.el, byTagName('DS-BRAND-ICON')).length > 0
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const size = this.size || ''
    const state = alertState(this.color)
    const stateWord = state && i18nDsAlertState[this.language][state]
    // outline colors keep the light brand surface; everything else is the dark surface
    const inverted = !this.color?.startsWith('outline-')
    const Heading = HEADING_TAGS.includes(this.headingLevel) ? this.headingLevel : 'h2'
    const a11yAttributes: { [key: string]: string } = this.alert
      ? { 'role': 'alert', 'aria-live': 'assertive', 'aria-atomic': 'true' }
      : { 'role': 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }

    return (
      <Host
        class={{
          'has-no-icon': this.noIcon,
          'has-brand-icon': this.hasBrandIcon,
          [`is-${this.color}`]: hasValue(this.color),
          [`is-${size}`]: hasValue(this.size),
        }}
      >
        <section id="notification" part="section">
          {!this.noIcon && state && <ds-icon name={ALERT_STATE_ICONS[state]} aria-hidden="true"></ds-icon>}
          {this.closable && (
            <ds-close
              part="close"
              inverted={inverted}
              onClick={ev => {
                stopEventBubbling(ev)
                this.close()
              }}
            ></ds-close>
          )}
          <div class="ds-notification-body" {...a11yAttributes}>
            {/* added after load so the live region announces it on insertion */}
            {this.didLoad && stateWord && <span class="sr-only">{stateWord}: </span>}
            {hasValue(this.heading) && <Heading part="heading">{this.heading}</Heading>}
            <span part="content">
              <slot onSlotchange={this.updateHasBrandIcon}></slot>
            </span>
          </div>
        </section>
      </Host>
    )
  }
}
