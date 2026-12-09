export const ariaBooleanToString = (value?: boolean | null) => {
  if (value === undefined || value === null) {
    return undefined
  }

  return !!value ? 'true' : 'false'
}

/**
 * Host attributes of a `role="tabpanel"` element (ds-tab-panel, ds-step-panel).
 */
export const tabPanelHostAttributes = (selected: boolean) => ({
  'role': 'tabpanel',
  'class': { 'is-selected': selected },
  'aria-hidden': selected ? null : 'true',
  'tabIndex': selected ? 0 : -1,
})
