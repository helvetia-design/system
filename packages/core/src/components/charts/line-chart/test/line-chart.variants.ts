export const TAG = 'line-chart'

export const HOST_VARIANTS = [
  'basic',
  'heading',
  'data-table-open',
  'legend-right',
  'legend-below',
  'axis-labels',
  'no-grid',
  'scale',
  'curves',
  'range-band',
  'reference-lines',
  'timeline',
  'ordinal',
  'many-series',
  // cspell:disable-next-line
  'colours',
  'scheme-red',
  'scheme-green',
  'scheme-purple',
  'scheme-tangerine',
  'active-entries',
  'fixed-size',
  'stress',
] as const

// many-series gets its data from an inline script, which renderToString does not run
export const SSR_VARIANTS = HOST_VARIANTS.filter(variant => variant !== 'many-series')
