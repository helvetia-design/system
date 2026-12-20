import { Element, Component, Method, h, Host, Prop, Event, EventEmitter, State } from '@stencil/core'
import {
  DsBreakpointObserver,
  DsBreakpoints,
  ListenToBreakpoints,
  dsBreakpoints,
  stopEventBubbling,
  raf,
  Logger,
  type LogInstance,
  hasValue,
  OneOf,
  Type,
} from '@utils'
import { AlertComponent } from '../alert-container.interfaces'
import { createAlertId } from '../alert-id'
import { alertState } from '../alert-state'
import { i18nDsAlertState } from '../alert-state.i18n'
import { getAlertIconName, getAlertSvg } from '../alert-icon'
import {
  SNACKBAR_COLORS,
  SnackbarActionClickDetail,
  SnackbarCloseClickDetail,
  SnackbarColor,
} from './snackbar.interfaces'
import { BUTTON_TARGETS, ButtonTarget } from '../../../actions/button/button.interfaces'
import {
  DsComponentInterface,
  DsConfigObserver,
  DsConfigState,
  ListenToConfig,
  defaultConfig,
  type DsLanguage,
} from '@global'
import { i18nDsSnackbar } from './snackbar.i18n'
import { HEADING_TAGS, HeadingTag } from '../../../structure/heading/heading.interfaces'
import { HTMLStencilElement } from '@stencil/core/internal'
import { pauseHandlers } from '../alert-pause-handlers'

/**
 * Snackbar displays brief feedback messages at the bottom of the screen with optional action buttons and dismissal control.
 *
 * @slot - The snackbar message content.
 * @slot action - The action button (if used).
 * @part icon - The icon element.
 * @part content - The content wrapper containing the heading and message.
 * @part heading - The snackbar heading.
 * @part message - The snackbar message element.
 * @part action - The action button group.
 * @part button - The action button element.
 * @part close - The close button element.
 */
@Component({
  tag: 'ds-snackbar',
  styleUrl: 'snackbar.host.scss',
  shadow: true,
})
export class Snackbar implements DsComponentInterface, AlertComponent, DsBreakpointObserver, DsConfigObserver {
  log!: LogInstance

  @Logger('snackbar')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() isMobile = dsBreakpoints.isMobile
  @State() mobileOpenState = false
  @State() didLoad = false
  @State() language: DsLanguage = defaultConfig.language

  private focusContentOnRender = false

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * Defines the color of the element
   * Color type primary is deprecated, please use info instead.
   */
  @Prop()
  @OneOf(SNACKBAR_COLORS)
  readonly color?: SnackbarColor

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
  @Type('string')
  readonly heading: string = ''

  /**
   * Defines the message of the notification as plain text.
   */
  @Prop()
  @Type('string')
  readonly message: string = ''

  /**
   * Defines the icon of the notification, if not provided it will be derived from the color property.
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
   * Label of the action button.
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
  @OneOf(BUTTON_TARGETS)
  readonly actionTarget: ButtonTarget = '_blank'

  /**
   * Specifies the URL of the page the link goes to
   */
  @Prop()
  @Type('string')
  readonly actionHref: string = ''

  /**
   * @internal
   * The id of the snackbar, used for internal handling, if not provided a random id will be generated
   */
  @Prop()
  @Type('string')
  readonly alertId: string = createAlertId()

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
  @Event() dsCloseClick!: EventEmitter<SnackbarCloseClickDetail>

  /**
   * Emitted when the action button got clicked.
   */
  @Event() dsActionClick!: EventEmitter<SnackbarActionClickDetail>

  /**
   * @internal
   * Emitted when the component has loaded.
   */
  @Event() dsDidLoad!: EventEmitter<void>

  /**
   * @internal
   * Emitted when the snackbar got paused, either by mouse enter or by focus.
   */
  @Event() dsDidPause!: EventEmitter<void>

  /**
   * @internal
   * Emitted when the snackbar got resumed, either by mouse leave or by focus leaving the snackbar.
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

  componentDidRender(): void {
    if (this.focusContentOnRender) {
      this.focusContentOnRender = false
      this.el.shadowRoot?.getElementById('content')?.focus()
    }
  }

  /**
   * PUBLIC LISTENERS
   * ─────────────────────────────────────────────────────
   */

  @ListenToBreakpoints()
  listenToBreakpoint(breakpoints: DsBreakpoints): void {
    this.isMobile = breakpoints.mobile
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * @internal
   */
  @Method()
  @ListenToConfig()
  async configChanged(state: DsConfigState): Promise<void> {
    this.language = state.language
  }

  /**
   * Closes this notification
   */
  @Method()
  async close(): Promise<void> {
    this.dsCloseClick.emit()
    this.closeHandler(this.alertId)
  }

  /**
   * EVENT HANDLERS
   * ─────────────────────────────────────────────────────
   */

  private expand = () => {
    this.focusContentOnRender = true
    this.mobileOpenState = true
  }

  private pause = () => {
    this.dsDidPause.emit()
  }

  private resume = () => {
    this.dsDidResume.emit()
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const Heading = HEADING_TAGS.includes(this.headingLevel) ? this.headingLevel : 'h2'
    const iconName = getAlertIconName(this.icon, this.color)
    const svgContent = getAlertSvg(this.svg)
    const state = alertState(this.color)
    const stateWord = this.color === undefined ? '' : state && i18nDsAlertState[this.language][state]
    const { showNotification, headingSeparator } = i18nDsSnackbar[this.language]
    const showNotificationLabel = hasValue(this.heading)
      ? `${showNotification}${headingSeparator}${this.heading}`
      : showNotification

    return (
      <Host
        class={{
          [`is-ready`]: this.didLoad,
          [`is-visible`]: this.visible,
          [`is-closable`]: this.closable,
          [`is-mobile-open`]: this.isMobile && this.mobileOpenState,
          [`is-mobile-closed`]: this.isMobile && !this.mobileOpenState,
          [`is-${this.color}`]: hasValue(this.color),
        }}
        {...pauseHandlers(this.el, this.pause, this.resume)}
      >
        {/* --------------------------------------*/}
        {/* Mobile                                */}
        {/* --------------------------------------*/}
        {this.isMobile && !this.mobileOpenState && (
          <button
            id="mobile-button"
            type="button"
            aria-expanded="false"
            aria-label={stateWord ? `${stateWord}: ${showNotificationLabel}` : showNotificationLabel}
            onClick={this.expand}
          >
            {svgContent ? (
              <ds-brand-icon svg={svgContent} size="sm" aria-hidden="true"></ds-brand-icon>
            ) : (
              <ds-icon name={iconName} aria-hidden="true"></ds-icon>
            )}
          </button>
        )}
        {/* --------------------------------------*/}
        {/* Icon                                  */}
        {/* --------------------------------------*/}
        {!svgContent && <ds-icon part="icon" id="icon" name={iconName} size={'md'}></ds-icon>}
        {svgContent && <ds-brand-icon id="icon" part="icon" svg={svgContent} size={'sm'}></ds-brand-icon>}
        {/* --------------------------------------*/}
        {/* Heading + Message                     */}
        {/* --------------------------------------*/}
        <div part="content" id="content" tabindex="-1" role="status" aria-live="polite" aria-atomic="true">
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
        <ds-button-group part="action" id="action">
          <slot name="action" />
          {this.action && (
            <ds-button
              color="primary"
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
          {this.closable && (
            <ds-close
              button
              button-color="secondary"
              part="close"
              onClick={ev => {
                stopEventBubbling(ev)
                this.close()
              }}
            ></ds-close>
          )}
        </ds-button-group>
      </Host>
    )
  }
}
