/**
 * Shared configuration for Line-chart component documentation pages.
 * Import and reuse this across all line-chart documentation MDX files to reduce duplication.
 */

export const LINE_CHART_DOC_CONFIG = {
  section: 'Components / Line-chart',
  color: 'purple' as const,
  tabs: [
    { label: 'Overview', storyId: 'components-charts-line-chart-line-chart--line-chart' },
    { label: 'Usage', storyId: 'components-charts-line-chart-usage--usage' },
    { label: 'Variants', storyId: 'components-charts-line-chart-variants-overview--overview' },
    { label: 'Styling', storyId: 'components-charts-line-chart-styling--styling' },
    { label: 'Accessibility', storyId: 'components-charts-line-chart-accessibility--accessibility' },
    { label: 'Testing', storyId: 'components-charts-line-chart-testing--testing' },
  ],
}

export const LINE_CHART_TAB_TITLES = {
  overview: 'Overview',
  usage: 'Usage',
  variants: 'Variants',
  styling: 'Styling',
  accessibility: 'Accessibility',
  testing: 'Testing',
}

/**
 * Helper to get tabs with active state set.
 * Usage: getLineChartTabs('usage')
 */
export const getLineChartTabs = (activeLabel: keyof typeof LINE_CHART_TAB_TITLES) => {
  return LINE_CHART_DOC_CONFIG.tabs.map(tab => ({
    ...tab,
    active: tab.label === LINE_CHART_TAB_TITLES[activeLabel],
  }))
}
