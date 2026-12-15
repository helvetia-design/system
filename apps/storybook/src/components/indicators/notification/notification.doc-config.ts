/**
 * Shared configuration for Notification component documentation pages.
 * Import and reuse this across all notification documentation MDX files to reduce duplication.
 */

export const NOTIFICATION_DOC_CONFIG = {
  section: 'Components / Notification',
  color: 'purple' as const,
  tabs: [
    { label: 'Overview', storyId: 'components-indicators-notification-notification--notification' },
    { label: 'Usage', storyId: 'components-indicators-notification-usage--usage' },
    { label: 'Variants', storyId: 'components-indicators-notification-variants-overview--overview' },
    { label: 'Styling', storyId: 'components-indicators-notification-styling--styling' },
    { label: 'Accessibility', storyId: 'components-indicators-notification-accessibility--accessibility' },
    { label: 'Testing', storyId: 'components-indicators-notification-testing--testing' },
  ],
}

export const NOTIFICATION_TAB_TITLES = {
  overview: 'Overview',
  usage: 'Usage',
  variants: 'Variants',
  styling: 'Styling',
  accessibility: 'Accessibility',
  testing: 'Testing',
}

/**
 * Helper to get tabs with active state set.
 * Usage: getNotificationTabs('usage')
 */
export const getNotificationTabs = (activeLabel: keyof typeof NOTIFICATION_TAB_TITLES) => {
  return NOTIFICATION_DOC_CONFIG.tabs.map(tab => ({
    ...tab,
    active: tab.label === NOTIFICATION_TAB_TITLES[activeLabel],
  }))
}
