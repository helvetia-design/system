import { hasValue, sanitizeSvg } from '@utils'
import { alertStateIcon } from './alert-state'

/** Icon name for a toast or snackbar: the explicit `icon`, else the state icon of `color`. */
export const getAlertIconName = (icon: string, color?: string): string =>
  hasValue(icon) ? icon : alertStateIcon(color)

/** Sanitized custom svg for a toast or snackbar icon, or `undefined` when none is set. */
export const getAlertSvg = (svg: string): string | undefined => (hasValue(svg) ? sanitizeSvg(svg) : undefined)
