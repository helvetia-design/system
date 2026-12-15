export type AlertState = 'info' | 'success' | 'warning' | 'danger'

export const ALERT_STATE_ICONS: Record<AlertState, string> = {
  info: 'info-circle',
  success: 'check-circle',
  warning: 'alert-triangle',
  danger: 'alert-octagon',
}

/** `primary` is the deprecated alias of `info`; an unset color has no state. */
export const alertState = (color?: string): AlertState | undefined =>
  color === 'primary' ? 'info' : color && color in ALERT_STATE_ICONS ? (color as AlertState) : undefined

export const alertStateIcon = (color?: string): string => ALERT_STATE_ICONS[alertState(color) ?? 'info']
