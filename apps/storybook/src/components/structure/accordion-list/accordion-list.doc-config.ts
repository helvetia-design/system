/**
 * Shared configuration for Accordion List component documentation pages.
 * Import and reuse this across all accordion list documentation MDX files to reduce duplication.
 */

export const ACCORDION_LIST_DOC_CONFIG = {
  section: 'Components / Accordion List',
  color: 'purple' as const,
  tabs: [
    { label: 'Overview', storyId: 'components-structure-accordion-list-accordion-list--accordion-list' },
    { label: 'Usage', storyId: 'components-structure-accordion-list-usage--usage' },
    { label: 'Variants', storyId: 'components-structure-accordion-list-variants-overview--overview' },
    { label: 'Styling', storyId: 'components-structure-accordion-list-styling--styling' },
    { label: 'Accessibility', storyId: 'components-structure-accordion-list-accessibility--accessibility' },
    { label: 'Testing', storyId: 'components-structure-accordion-list-testing--testing' },
  ],
}

export const ACCORDION_LIST_TAB_TITLES = {
  overview: 'Overview',
  usage: 'Usage',
  variants: 'Variants',
  styling: 'Styling',
  accessibility: 'Accessibility',
  testing: 'Testing',
}

/**
 * Helper to get tabs with active state set.
 * Usage: getAccordionListTabs('usage')
 */
export const getAccordionListTabs = (activeLabel: keyof typeof ACCORDION_LIST_TAB_TITLES) => {
  return ACCORDION_LIST_DOC_CONFIG.tabs.map(tab => ({
    ...tab,
    active: tab.label === ACCORDION_LIST_TAB_TITLES[activeLabel],
  }))
}
