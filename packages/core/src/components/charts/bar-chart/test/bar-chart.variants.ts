export const TAG = 'bar-chart'

export const HOST_VARIANTS = [
  'basic',
  'horizontal',
  'heading',
  'legend-right',
  'legend-below',
  'data-labels',
  'axis-labels',
  'no-grid',
  'negative',
  // cspell:disable-next-line
  'colours',
  'active-entries',
  'data-table-open',
  'fixed-size',
  'stress',
] as const

export const SSR_VARIANTS = HOST_VARIANTS
