import { Element, Component, Method, h, Host, Prop, State, Watch } from '@stencil/core'
import {
  raf,
  wait,
  motionDurationMs,
  hasValue,
  createPausableTimer,
  Logger,
  type LogInstance,
  PausableTimer,
  OneOf,
  Required,
  Type,
} from '@utils'
import {
  Alert,
  AlertComponent,
  AlertType,
  AlertContainerSize,
  ALERT_TYPES,
  ALERT_CONTAINER_SIZES,
} from './alert-container.interfaces'
import { createAlertId } from './alert-id'
import { DsComponentInterface } from '@global'
import { HTMLStencilElement } from '@stencil/core/internal'

/**
 * Alert Container manages and displays a queue of toast or snackbar notifications with automatic dismissal and deduplication.
 */
@Component({
  tag: 'ds-alert-container',
  styleUrl: 'alert-container.host.scss',
  shadow: true,
})
export class AlertContainer implements DsComponentInterface {
  log!: LogInstance

  @Logger('alert-container')
  createLogger(log: LogInstance) {
    this.log = log
  }

  @Element() el!: HTMLStencilElement

  @State() alerts: AlertComponent[] = []

  private maxVisibleItems = 5
  private alertTimers: Record<string, PausableTimer> = {}

  /**
   * PUBLIC PROPERTY API
   * ─────────────────────────────────────────────────────
   */

  /**
   * @deprecated Has no effect; alert motion follows the global motion config. Removed in 1.0.0.
   */
  @Prop()
  @Type('boolean')
  readonly animated: boolean = false

  /**
   * Defines the layout container size a toast's max-width follows: `default`, `fluid` or `compact`.
   */
  @Prop({ reflect: true })
  @OneOf(ALERT_CONTAINER_SIZES)
  readonly container: AlertContainerSize = 'default'

  /**
   * Defines the display type: `toast` (top-right overlay) or `snackbar` (bottom banner).
   */
  @Prop()
  @Required()
  @OneOf(ALERT_TYPES)
  readonly type: AlertType = 'toast'

  private warnedDeprecations = new Set<string>()

  @Watch('animated')
  animatedChanged() {
    if (this.animated) this.warnDeprecatedProp('animated')
  }

  componentWillLoad() {
    this.animatedChanged()
  }

  private warnDeprecatedProp(prop: string) {
    if (this.warnedDeprecations.has(prop)) return
    this.warnedDeprecations.add(prop)
    console.warn(`[ds-alert-container] \`${prop}\` is deprecated and has no effect. Removed in 1.0.0.`)
  }

  /**
   * PUBLIC METHODS
   * ─────────────────────────────────────────────────────
   */

  /**
   * Adds an alert to the queue and returns its generated ID.
   */
  @Method()
  async addAlert(alert: Alert): Promise<string> {
    if (this.hasDuplications(alert)) {
      return ''
    }

    const alertId = createAlertId()
    const duration = this.getDuration(alert)
    const component: AlertComponent = {
      ...alert,
      visible: false,
      duration,
      alertId,
    }

    this.alerts = [...this.alerts, component]
    return alertId
  }

  /**
   * Removes the alert with the given ID.
   */
  @Method()
  async removeAlert(id: string) {
    this.clearTimer(id)
    this.alerts = this.alerts.map(n => (n.alertId === id ? { ...n, visible: false } : n))

    await wait(motionDurationMs(this.el, 'moderate'))
    this.alerts = this.alerts.filter(n => n.alertId !== id)
  }

  /**
   * Removes all alerts.
   */
  @Method()
  async removeAll() {
    const ids = new Set(this.alerts.map(n => n.alertId))
    ids.forEach(id => this.clearTimer(id))
    this.alerts = this.alerts.map(n => (ids.has(n.alertId) ? { ...n, visible: false } : n))

    await wait(motionDurationMs(this.el, 'moderate'))
    this.alerts = this.alerts.filter(n => !ids.has(n.alertId))
  }

  /**
   * PRIVATE METHODS
   * ─────────────────────────────────────────────────────
   */

  private activeTimer(id: string, duration?: number | 'infinite') {
    if (typeof duration === 'number' && !this.alertTimers[id]) {
      this.alertTimers[id] = createPausableTimer(
        () => {
          this.removeAlert(id)
        },
        duration + motionDurationMs(this.el, 'moderate'),
      )
    }
  }

  private clearTimer(id: string) {
    this.alertTimers[id]?.clear()
    delete this.alertTimers[id]
  }

  private getDuration(alert: Alert): number | 'infinite' {
    let duration: number | 'infinite' = 4000
    // danger and actionable toasts never auto-close: errors must not vanish, an action needs time
    if (this.type === 'toast' && (alert.color === 'danger' || hasValue(alert.action))) {
      duration = 'infinite'
    } else if (alert.duration === 'infinite' || alert.duration === 0) {
      duration = 'infinite'
    } else if (alert.duration === undefined) {
      //
      // Toasts
      if (this.type === 'toast') {
        if (alert.color === 'warning') {
          duration = 5000
        }
      }
      //
      // Snackbars
      else {
        duration = 'infinite'
      }
    } else {
      duration = alert.duration
    }
    return duration
  }

  private present(alert: AlertComponent): void {
    // start the timer only once the alert is rendered, so queued alerts do not expire unseen
    this.activeTimer(alert.alertId, alert.duration)
    raf(() => {
      this.alerts = this.alerts.map(n => (n.alertId === alert.alertId ? { ...n, visible: true } : n))
    })
  }

  private hasDuplications(alert: Alert): boolean {
    const existing = this.alerts.find(
      n => n.color === alert.color && n.message === alert.message && n.heading === alert.heading,
    )
    return !!existing
  }

  /**
   * RENDER
   * ─────────────────────────────────────────────────────
   */

  render() {
    const visibleAlerts = this.alerts.slice(0, this.maxVisibleItems)
    const AlertElement = this.type === 'toast' ? 'ds-toast' : 'ds-snackbar'

    return (
      <Host
        class={{
          'is-toast': this.type === 'toast',
          'is-snackbar': this.type === 'snackbar',
        }}
      >
        <div
          id="wrapper"
          class={{
            'ds-container': this.type === 'toast',
            'is-fluid': this.type === 'toast' && this.container === 'fluid',
            'is-compact': this.type === 'toast' && this.container === 'compact',
          }}
        >
          {visibleAlerts.map(alert => (
            <AlertElement
              key={alert.alertId}
              id={alert.alertId}
              alertId={alert.alertId}
              visible={alert.visible}
              heading={alert.heading}
              headingLevel={alert.headingLevel}
              message={alert.message}
              color={alert.color as any}
              duration={alert.duration}
              closable={alert.closable}
              closeHandler={() => alert.closeHandler?.(alert.alertId)}
              action={alert.action}
              actionIcon={alert.actionIcon}
              actionTarget={alert.actionTarget}
              actionHref={alert.actionHref}
              actionHandler={() => alert.actionHandler?.(alert.alertId)}
              onDsCloseClick={() => this.removeAlert(alert.alertId)}
              onDsDidLoad={() => this.present(alert)}
              onDsDidPause={() => {
                this.alertTimers[alert.alertId] && this.alertTimers[alert.alertId].pause()
              }}
              onDsDidResume={() => {
                this.alertTimers[alert.alertId] && this.alertTimers[alert.alertId].resume()
              }}
            ></AlertElement>
          ))}
        </div>
      </Host>
    )
  }
}
