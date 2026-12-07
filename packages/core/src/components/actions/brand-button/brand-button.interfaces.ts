export const BRAND_BUTTON_COLORS = ['purple', 'red', 'yellow', 'green'] as const
export const BRAND_BUTTON_SIZES = ['lg'] as const

export type BrandButtonColor = (typeof BRAND_BUTTON_COLORS)[number]
export type BrandButtonSize = (typeof BRAND_BUTTON_SIZES)[number] | undefined

export interface BrandButtonCustomEvent<T> extends CustomEvent<T> {
  detail: T
  target: HTMLDsBrandButtonElement
}

export type BrandButtonBlurDetail = void
export type BrandButtonBlur = BrandButtonCustomEvent<BrandButtonBlurDetail>

export type BrandButtonFocusDetail = void
export type BrandButtonFocus = BrandButtonCustomEvent<BrandButtonFocusDetail>

export type BrandButtonClickDetail = MouseEvent
export type BrandButtonClick = BrandButtonCustomEvent<BrandButtonClickDetail>

export type BrandButtonNavigateDetail = MouseEvent
export type BrandButtonNavigate = BrandButtonCustomEvent<BrandButtonNavigateDetail>
