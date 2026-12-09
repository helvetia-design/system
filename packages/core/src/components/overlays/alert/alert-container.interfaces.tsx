import { ButtonTarget } from '../../actions/button/button.interfaces'
import { HeadingTag } from '../../structure/heading/heading.interfaces'

export const ALERT_TYPES = ['toast', 'snackbar'] as const

/**
 * @deprecated Only used by the deprecated `container` prop of `ds-alert-container`. Removed in 1.0.0.
 */
export const ALERT_CONTAINER_SIZES = ['fluid', 'detail-page', 'compact', 'blog-page', 'wide'] as const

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

/**
 * @deprecated Only used by the deprecated `container` prop of `ds-alert-container`. Removed in 1.0.0.
 */
export type AlertContainerSize = (typeof ALERT_CONTAINER_SIZES)[number]

export type AlertColors = (typeof ALERT_COLORS)[number]

export type Alert = {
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
