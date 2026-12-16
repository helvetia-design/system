/**
 * Shared configuration for Area-chart component documentation pages.
 * Import and reuse this across all area-chart documentation MDX files to reduce duplication.
 */

export const AREA_CHART_DOC_CONFIG = {
  section: 'Components / Area-chart',
  color: 'purple' as const,
  tabs: [
    { label: 'Overview', storyId: 'components-charts-area-chart-area-chart--area-chart' },
    { label: 'Usage', storyId: 'components-charts-area-chart-usage--usage' },
    { label: 'Variants', storyId: 'components-charts-area-chart-variants-overview--overview' },
    { label: 'Styling', storyId: 'components-charts-area-chart-styling--styling' },
    { label: 'Accessibility', storyId: 'components-charts-area-chart-accessibility--accessibility' },
    { label: 'Testing', storyId: 'components-charts-area-chart-testing--testing' },
  ],
}

export const AREA_CHART_TAB_TITLES = {
  overview: 'Overview',
  usage: 'Usage',
  variants: 'Variants',
  styling: 'Styling',
  accessibility: 'Accessibility',
  testing: 'Testing',
}

/**
 * Helper to get tabs with active state set.
 * Usage: getAreaChartTabs('usage')
 */
export const getAreaChartTabs = (activeLabel: keyof typeof AREA_CHART_TAB_TITLES) => {
  return AREA_CHART_DOC_CONFIG.tabs.map(tab => ({
    ...tab,
    active: tab.label === AREA_CHART_TAB_TITLES[activeLabel],
  }))
}
