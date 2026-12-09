export const TAG = 'accordion'

/** Shared by the style (hybrid) and host suites. */
export const VARIANTS = ['basic', 'nested', 'markers', 'left-markers', 'stack-item', 'accordions', 'button-accordion']

/** Host only: the inverted and disabled looks have no hybrid counterpart. */
export const VARIANTS_HOST = [...VARIANTS, 'inverted', 'disabled']
