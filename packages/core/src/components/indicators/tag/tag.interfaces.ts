export const TAG_COLORS = [
  'grey',
  'primary',
  'white',
  'purple-light',
  'red-light',
  'yellow-light',
  'green-light',
  'purple-dark',
  'red-dark',
  'yellow-dark',
  'green-dark',
] as const

/** `md` is a deprecated alias of `base`. */
export const TAG_SIZES = ['sm', 'base', 'lg', 'md'] as const

export type TagColor = (typeof TAG_COLORS)[number]
export type TagSize = (typeof TAG_SIZES)[number]

export interface TagCustomEvent<T> extends CustomEvent<T> {
  detail: T
  target: HTMLDsTagElement
}

export type TagCloseClickDetail = MouseEvent
export type TagCloseClick = TagCustomEvent<TagCloseClickDetail>

export type TagChangeDetail = boolean
export type TagChange = TagCustomEvent<TagChangeDetail>
