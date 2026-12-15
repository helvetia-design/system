export const TAG = 'card'

export const VARIANTS = [
  'basic',
  'tile',
  'centered',
  'colors',
  'inverted-surface',
  'colored-surface',
  'spaces',
  'combi-header',
  'fullheight',
  'images',
  'image-teaser',
]

// host-only: 'slots' has no section in card.style.html
export const HOST_VARIANTS = ['basic', 'slots', ...VARIANTS.slice(1)]
