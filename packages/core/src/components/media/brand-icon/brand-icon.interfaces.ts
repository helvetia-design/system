export const BRAND_ICON_COLORS = ['purple', 'red', 'yellow', 'green'] as const

export const BRAND_ICON_SIZES = ['sm', 'lg'] as const

export type BrandIconColor = (typeof BRAND_ICON_COLORS)[number] | undefined
export type BrandIconSize = (typeof BRAND_ICON_SIZES)[number] | undefined
