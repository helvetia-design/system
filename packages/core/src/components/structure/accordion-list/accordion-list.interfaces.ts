export const ACCORDION_LIST_SIZES = ['lg'] as const

export type AccordionListSize = (typeof ACCORDION_LIST_SIZES)[number]
