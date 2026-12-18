/**
 * Shared configuration for Bar-chart component documentation pages.
 * Import and reuse this across all bar-chart documentation MDX files to reduce duplication.
 */

export const BAR_CHART_DOC_CONFIG = {
  section: 'Components / Bar-chart',
  color: 'purple' as const,
  tabs: [
    { label: 'Overview', storyId: 'components-charts-bar-chart-bar-chart--bar-chart' },
    { label: 'Usage', storyId: 'components-charts-bar-chart-usage--usage' },
    { label: 'Variants', storyId: 'components-charts-bar-chart-variants-overview--overview' },
    { label: 'Styling', storyId: 'components-charts-bar-chart-styling--styling' },
    { label: 'Accessibility', storyId: 'components-charts-bar-chart-accessibility--accessibility' },
    { label: 'Testing', storyId: 'components-charts-bar-chart-testing--testing' },
  ],
}

export const BAR_CHART_TAB_TITLES = {
  overview: 'Overview',
  usage: 'Usage',
  variants: 'Variants',
  styling: 'Styling',
  accessibility: 'Accessibility',
  testing: 'Testing',
}

/**
 * Helper to get tabs with active state set.
 * Usage: getBarChartTabs('usage')
 */
export const getBarChartTabs = (activeLabel: keyof typeof BAR_CHART_TAB_TITLES) => {
  return BAR_CHART_DOC_CONFIG.tabs.map(tab => ({
    ...tab,
    active: tab.label === BAR_CHART_TAB_TITLES[activeLabel],
  }))
}
