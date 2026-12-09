import { Element, Component, Method, h, Host, Prop, Event, EventEmitter, State } from '@stencil/core'
import { stopEventBubbling, raf, sanitizeSvg, Logger, type LogInstance, hasValue, OneOf, Required, Type } from '@utils'
import { AlertComponent } from '../alert-container.interfaces'
import { createAlertId } from '../alert-id'
import { alertState, alertStateIcon } from '../alert-state'
import { i18nDsAlertState } from '../alert-state.i18n'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  ListenToConfig,
  defaultConfig,
  type DsLanguage,
} from '@global'
import {
  ToastActionClickDetail,
  ToastCloseClickDetail,
  ToastColor,
  ToastDuration,
  TOAST_COLORS,
  TOAST_TARGETS,
} from './toast.interfaces'
import { ButtonTarget } from '../../../actions/button/button.interfaces'
import { HEADING_TAGS, HeadingTag } from '../../../structure/heading/heading.interfaces'
import { HTMLStencilElement } from '@stencil/core/internal'

/**
 * Toast displays temporary notification messages that appear at the top of the page and auto-dismiss with optional action buttons and close control.
 *
 * @slot - The toast message content.
 * @slot action - The action button (if used).
 * @part icon - The icon element.
 * @part content - The content wrapper containing the heading and message.
 * @part heading - The toast heading.
 * @part message - The toast message element.
 * @part button - The action button element.
 * @part close - The close button element.
 */
@Component({
  tag: 'ds-toast',
  styleUrl: 'toast.host.scss',
  shadow: true,
})
export class Toast implements DsComponentInterface, AlertComponent, DsConfigObserver {
  log!: LogInstance

  @Logger('toast')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() animated = false
  @State() didLoad = false
  @State() didPause = false
  @State() language: DsLanguage = defaultConfig.language

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Defines the color of the element
   * Color type primary is deprecated, please use info instead.
   */
  @Prop()
  @OneOf(TOAST_COLORS)
  readonly color?: ToastColor

  /**
   * If `true` the notification can be closed by the user.
   */
  @Prop()
  @Type('boolean')
  readonly closable: boolean = false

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
  @Required()
  @Type('string')
  readonly heading!: string

  /**
   * Defines the message of the notification as html content
   */
  @Prop()
  @Required()
  @Type('string')
  readonly message!: string

  /**
   * Defines the icon of the notification.
   */
  @Prop()
  @Type('string')
  readonly icon: string = ''

  /**
   * Defines the svg content of the icon
   */
  @Prop()
  @Type('string')
  readonly svg: string = ''

  /**
   * Defines the icon of the notification, if not provided it will be derived from the color property
   */
  @Prop()
  @Type('string')
  readonly action: string = ''

  /**
   * Defines the icon of the action button.
   */
  @Prop()
  @Type('string')
  readonly actionIcon: string = ''

  /**
   * Specifies where to open the linked document.
   */
  @Prop()
  @OneOf(TOAST_TARGETS)
  readonly actionTarget: ButtonTarget = '_blank'

  /**
   * Specifies the URL of the page the link goes to
   */
  @Prop()
  @Type('string')
  readonly actionHref: string = ''

  /**
   * @internal
   * The id of the toast, used for internal handling, if not provided a random id will be generated
   */
  @Prop()
  @Type('string')
  readonly alertId: string = createAlertId()

  /**
   * @internal
   * The duration of the toast in milliseconds.
   */
  @Prop()
  readonly duration: ToastDuration = 0

  /**
   * @internal
   * If `true` the notification is visible.
   */
  @Prop({ reflect: true })
  @Type('boolean')
  readonly visible: boolean = true

  /**
   * @internal Handler for on close event
   */
  @Prop() readonly closeHandler: (id: string) => void = () => void 0

  /**
   * @internal Handler for on action event
   */
  @Prop() readonly actionHandler: (id: string) => void = () => void 0

  /**
   * Emitted when the close button got clicked.
   */
  @Event() dsCloseClick!: EventEmitter<ToastCloseClickDetail>

  /**
   * Emitted when the action button got clicked.
   */
  @Event() dsActionClick!: EventEmitter<ToastActionClickDetail>

  /**
   * @internal
   * Emitted when the component has loaded.
   */
  @Event() dsDidLoad!: EventEmitter<void>

  /**
   * @internal
   * Emitted when the alert got paused, either by mouse enter or by focus.
   */
  @Event() dsDidPause!: EventEmitter<void>

  /**
   * @internal
   * Emitted when the alert got resumed, either by mouse leave or by focus leaving the alert.
   */
  @Event() dsDidResume!: EventEmitter<void>

  /**
   * LIFECYCLE
   * ─────────────────────────────────────────────────────
   */

  componentDidLoad(): void {
    raf(() => {
      this.didLoad = true
      this.dsDidLoad.emit()
    })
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
    this.closeHandler(this.alertId)
  }

  /**
   * @internal define config for the component
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.animated = state.animated
    this.language = state.language
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private generateSvgContent = () => {
    if (hasValue(this.svg)) {
      return sanitizeSvg(this.svg)
    }
    return undefined
  }

  private generateIconName = () => (hasValue(this.icon) ? this.icon : alertStateIcon(this.color))

  /** Danger and actionable toasts never auto-close, so they always offer a close button. */
  private get isClosable() {
    return this.closable || this.color === 'danger' || hasValue(this.action)
  }

  private pause = () => {
    this.didPause = true
    this.dsDidPause.emit()
  }

  private resume = () => {
    this.didPause = false
    this.dsDidResume.emit()
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const Heading = HEADING_TAGS.includes(this.headingLevel) ? this.headingLevel : 'h2'
    const iconName = this.generateIconName()
    const state = alertState(this.color)
    const stateWord = this.color === undefined ? '' : state && i18nDsAlertState[this.language][state]
    const svgContent = this.generateSvgContent()

    const hasDuration = this.duration !== undefined && this.duration !== 'infinite' && this.duration > 0
    const hasProgressBar = this.visible && this.didLoad && hasDuration

    const durationVariable = hasDuration
      ? {
          '--toast-progress-duration': `${this.duration}ms`,
        }
      : {}

    return (
      <Host
        class={{
          [`is-ready`]: this.didLoad,
          [`is-paused`]: this.didPause,
          [`is-visible`]: this.visible,
          [`has-progress-bar`]: hasProgressBar && this.animated,
          [`is-closable`]: this.isClosable,
          [`is-action`]: hasValue(this.action),
          [`is-${this.color}`]: this.color !== undefined,
        }}
        style={durationVariable}
        onMouseEnter={this.pause}
        onMouseLeave={() => {
          if (!this.el.matches(':focus-within')) this.resume()
        }}
        onFocusin={this.pause}
        onFocusout={(ev: FocusEvent) => {
          const focusStaysInside = ev.relatedTarget instanceof Node && this.el.contains(ev.relatedTarget)
          if (!focusStaysInside && !this.el.matches(':hover')) this.resume()
        }}
      >
        {/* --------------------------------------*/}
        {/* Icon                                  */}
        {/* --------------------------------------*/}
        {!hasValue(svgContent) && <ds-icon id="icon" part="icon" name={iconName} size="md"></ds-icon>}
        {hasValue(svgContent) && <ds-icon id="icon" part="icon" svg={svgContent}></ds-icon>}
        {/* --------------------------------------*/}
        {/* Heading + Message                     */}
        {/* --------------------------------------*/}
        <div part="content" id="content" role={this.color === 'danger' ? 'alert' : 'status'} aria-atomic="true">
          {/* children appear only after load so the live region is announced when they are inserted */}
          {this.didLoad && stateWord && <span class="sr-only">{stateWord}: </span>}
          {this.didLoad && this.heading && <Heading part="heading">{this.heading}</Heading>}
          {this.didLoad && (
            <span part="message">
              {this.message}
              <slot></slot>
            </span>
          )}
        </div>
        {/* --------------------------------------*/}
        {/* Action Button                         */}
        {/* --------------------------------------*/}
        {hasValue(this.action) && (
          <ds-button
            id="action"
            color="primary"
            inverted
            size="sm"
            part="button"
            icon={this.actionIcon}
            target={this.actionTarget}
            href={this.actionHref}
            onClick={ev => {
              ev.stopPropagation()
              this.dsActionClick.emit(ev)
              this.actionHandler(this.alertId)
            }}
          >
            {this.action}
          </ds-button>
        )}
        {/* --------------------------------------*/}
        {/* Close Button                          */}
        {/* --------------------------------------*/}
        {this.isClosable && (
          <ds-close
            part="close"
            inverted
            onClick={ev => {
              stopEventBubbling(ev)
              this.close()
            }}
          ></ds-close>
        )}
      </Host>
    )
  }
}
