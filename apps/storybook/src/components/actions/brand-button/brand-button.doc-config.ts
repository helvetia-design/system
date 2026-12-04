/**
 * Shared configuration for Brand Button component documentation pages.
 * Import and reuse this across all brand button documentation MDX files to reduce duplication.
 */

export const BRAND_BUTTON_DOC_CONFIG = {
  section: 'Components / Brand Button',
  color: 'purple' as const,
  tabs: [
    { label: 'Overview', storyId: 'components-actions-brandbutton-brandbutton--brand-button' },
    { label: 'Usage', storyId: 'components-actions-brandbutton-usage--usage' },
    { label: 'Variants', storyId: 'components-actions-brandbutton-variants-overview--overview' },
    { label: 'Styling', storyId: 'components-actions-brandbutton-styling--styling' },
    { label: 'Accessibility', storyId: 'components-actions-brandbutton-accessibility--accessibility' },
    { label: 'Testing', storyId: 'components-actions-brandbutton-testing--testing' },
  ],
}

export const BRAND_BUTTON_TAB_TITLES = {
  overview: 'Overview',
  usage: 'Usage',
  variants: 'Variants',
  styling: 'Styling',
  accessibility: 'Accessibility',
  testing: 'Testing',
}

/**
 * Helper to get tabs with active state set.
 * Usage: getBrandButtonTabs('usage')
 */
export const getBrandButtonTabs = (activeLabel: keyof typeof BRAND_BUTTON_TAB_TITLES) => {
  return BRAND_BUTTON_DOC_CONFIG.tabs.map(tab => ({
    ...tab,
    active: tab.label === BRAND_BUTTON_TAB_TITLES[activeLabel],
  }))
}
