import { ButtonTarget } from '../../actions/button/button.interfaces'
import { HeadingTag } from '../../structure/heading/heading.interfaces'

export const ALERT_TYPES = ['toast', 'snackbar'] as const

export const ALERT_CONTAINER_SIZES = ['default', 'fluid', 'compact'] as const

export const ALERT_COLORS = [
  'primary',
  'info',
  'success',
  'warning',
  'danger',
  'outline-base',
  'outline-purple',
  'outline-green',
  'outline-yellow',
  'outline-red',
] as const

export type AlertType = (typeof ALERT_TYPES)[number]

export type AlertContainerSize = (typeof ALERT_CONTAINER_SIZES)[number]

export type AlertColors = (typeof ALERT_COLORS)[number]

export type Alert = {
  /**
   * Layout container size the toast's max-width follows (`default`, `fluid`, `compact`). Set on the shared toast
   * container, so the last `create()` call wins. Toast only; snackbars ignore it.
   * @default 'default'
   */
  container?: AlertContainerSize
  color?: AlertColors
  heading: string
  headingLevel?: HeadingTag
  message: string
  duration?: number | 'infinite'
  closable: boolean
  closeHandler?: (id: string) => void
  action?: string
  actionIcon?: string
  actionTarget?: ButtonTarget
  actionHref?: string
  actionHandler?: (id: string) => void
}

export type AlertComponent = Alert & {
  alertId: string
  visible: boolean
}
