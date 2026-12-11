import { hasValue, sanitizeSvg } from '@utils'
import { ToastColor } from './toast/toast.interfaces'
import { SnackbarColor } from './snackbar/snackbar.interfaces'

/** Icon name for a toast or snackbar: the explicit `icon`, else derived from `color`. */
export const getAlertIconName = (icon: string, color?: ToastColor | SnackbarColor): string => {
  if (hasValue(icon)) return icon
  switch (color) {
    case 'info':
      return 'information'
    case 'success':
      return 'check'
    case 'warning':
    case 'danger':
      return 'alert'
    default:
      return 'bell'
  }
}

/** Sanitized custom svg for a toast or snackbar icon, or `undefined` when none is set. */
export const getAlertSvg = (svg: string): string | undefined => (hasValue(svg) ? sanitizeSvg(svg) : undefined)
