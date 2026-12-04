/**
 * Shared configuration for Status label component documentation pages.
 * Import and reuse this across all status-label documentation MDX files to reduce duplication.
 */

export const STATUS_LABEL_DOC_CONFIG = {
  section: 'Components / Status-label',
  color: 'purple' as const,
  tabs: [
    { label: 'Overview', storyId: 'components-indicators-status-label-status-label--status-label' },
    { label: 'Usage', storyId: 'components-indicators-status-label-usage--usage' },
    { label: 'Variants', storyId: 'components-indicators-status-label-variants-overview--overview' },
    { label: 'Styling', storyId: 'components-indicators-status-label-styling--styling' },
    { label: 'Accessibility', storyId: 'components-indicators-status-label-accessibility--accessibility' },
    { label: 'Testing', storyId: 'components-indicators-status-label-testing--testing' },
  ],
}

export const STATUS_LABEL_TAB_TITLES = {
  overview: 'Overview',
  usage: 'Usage',
  variants: 'Variants',
  styling: 'Styling',
  accessibility: 'Accessibility',
  testing: 'Testing',
}

/**
 * Helper to get tabs with active state set.
 * Usage: getStatusLabelTabs('usage')
 */
export const getStatusLabelTabs = (activeLabel: keyof typeof STATUS_LABEL_TAB_TITLES) => {
  return STATUS_LABEL_DOC_CONFIG.tabs.map(tab => ({
    ...tab,
    active: tab.label === STATUS_LABEL_TAB_TITLES[activeLabel],
  }))
}
