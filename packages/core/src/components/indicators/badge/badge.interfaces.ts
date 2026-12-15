export const BADGE_SIZES = ['xs', 'sm', 'base', 'lg'] as const
export const BADGE_COLORS = [
  'danger',
  'info',
  'success',
  'warning',
  'primary',
  'purple',
  'red',
  'yellow',
  'green',
  'light-blue',
  'disabled',
  'invalid',
  'done',
] as const

export type BadgeSize = (typeof BADGE_SIZES)[number]
export type BadgeColor = (typeof BADGE_COLORS)[number]
