export const MENU_PLACEMENTS = [
  'bottom-start',
  'bottom',
  'bottom-end',
  'top-start',
  'top',
  'top-end',
  'right-start',
  'left-start',
] as const
export type MenuPlacement = (typeof MENU_PLACEMENTS)[number]

export const MENU_FOCUS_TARGETS = ['first', 'last', 'none'] as const
export type MenuFocusTarget = (typeof MENU_FOCUS_TARGETS)[number]

export type MenuItemSelectDetail = {
  /** The `value` of the selected item, or `undefined` when it has none. */
  value: string | undefined
}

export type MenuPresentDetail = { trigger: HTMLElement | undefined }
export type MenuDismissDetail = { trigger: HTMLElement | undefined }
