export const TAG = 'button'

export const VARIANTS = [
  'basic',
  'shadow',
  'link',
  'colors',
  'inverted',
  'sizes',
  'wide',
  'long-content',
  'flat',
  'disabled',
  'html-tags',
  'square',
  'icon',
  'loading',
  'group',
  'two-row-button-group',
  'group-column',
]

// host-only: no section in button.style.html
export const HOST_VARIANTS = [
  'basic',
  'shadow',
  'badge',
  ...VARIANTS.slice(2).filter(variant => variant !== 'html-tags'),
]
