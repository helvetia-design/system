export const STATUS_LABEL_COLORS = [
  'grey',
  'info',
  'success',
  'warning',
  'danger',
  'primary-dark',
  'purple-light',
  'purple-dark',
  'red-light',
  'red-dark',
  'yellow-light',
  'yellow-dark',
  'green-light',
  'green-dark',
] as const

export const STATUS_LABEL_SIZES = ['xs', 'sm', 'base'] as const

export type StatusLabelColor = (typeof STATUS_LABEL_COLORS)[number]
export type StatusLabelSize = (typeof STATUS_LABEL_SIZES)[number]
