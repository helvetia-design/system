export const CHOICE_LIST_SELECTIONS = ['none', 'single', 'multiple'] as const
export const CHOICE_LIST_INDICATORS = ['check', 'control', 'none'] as const

export type ChoiceListSelection = (typeof CHOICE_LIST_SELECTIONS)[number]
export type ChoiceListIndicator = (typeof CHOICE_LIST_INDICATORS)[number]

/** The selected value: a string for `single`, an array of strings for `multiple`. */
export type ChoiceListChangeDetail = string | string[]

/** Detail of `dsToggle` on a `ds-choice-group`. */
export type ChoiceGroupToggleDetail = { open: boolean }
