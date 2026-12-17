/**
 * Shared configuration for Choice List component documentation pages.
 */

export const CHOICE_LIST_DOC_CONFIG = {
  section: 'Components / Choice List',
  color: 'purple' as const,
  tabs: [
    { label: 'Overview', storyId: 'components-structure-choice-list-choice-list--choice-list' },
    { label: 'Usage', storyId: 'components-structure-choice-list-usage--usage' },
    { label: 'Variants', storyId: 'components-structure-choice-list-variants-overview--overview' },
    { label: 'Styling', storyId: 'components-structure-choice-list-styling--styling' },
    { label: 'Accessibility', storyId: 'components-structure-choice-list-accessibility--accessibility' },
    { label: 'Testing', storyId: 'components-structure-choice-list-testing--testing' },
  ],
}

export const CHOICE_LIST_TAB_TITLES = {
  overview: 'Overview',
  usage: 'Usage',
  variants: 'Variants',
  styling: 'Styling',
  accessibility: 'Accessibility',
  testing: 'Testing',
}

export const getChoiceListTabs = (activeLabel: keyof typeof CHOICE_LIST_TAB_TITLES) => {
  return CHOICE_LIST_DOC_CONFIG.tabs.map(tab => ({
    ...tab,
    active: tab.label === CHOICE_LIST_TAB_TITLES[activeLabel],
  }))
}
