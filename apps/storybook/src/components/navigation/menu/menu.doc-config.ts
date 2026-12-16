/**
 * Shared configuration for Menu component documentation pages.
 */

export const MENU_DOC_CONFIG = {
  section: 'Components / Menu',
  color: 'purple' as const,
  tabs: [
    { label: 'Overview', storyId: 'components-navigation-menu-menu--menu' },
    { label: 'Usage', storyId: 'components-navigation-menu-usage--usage' },
    { label: 'Variants', storyId: 'components-navigation-menu-variants-overview--overview' },
    { label: 'Styling', storyId: 'components-navigation-menu-styling--styling' },
    { label: 'Accessibility', storyId: 'components-navigation-menu-accessibility--accessibility' },
    { label: 'Testing', storyId: 'components-navigation-menu-testing--testing' },
  ],
}

export const MENU_TAB_TITLES = {
  overview: 'Overview',
  usage: 'Usage',
  variants: 'Variants',
  styling: 'Styling',
  accessibility: 'Accessibility',
  testing: 'Testing',
}

export const getMenuTabs = (activeLabel: keyof typeof MENU_TAB_TITLES) => {
  return MENU_DOC_CONFIG.tabs.map(tab => ({
    ...tab,
    active: tab.label === MENU_TAB_TITLES[activeLabel],
  }))
}
