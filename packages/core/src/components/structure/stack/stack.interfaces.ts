export const STACK_LAYOUTS = ['horizontal', 'vertical', 'horizontal-reverse', 'vertical-reverse'] as const

export const STACK_SPACES = ['auto', 'none', '2xs', 'xs', 'sm', 'base', 'md', 'lg', 'xl', '2xl'] as const
export const STACK_PADDINGS = ['none', '2xs', 'xs', 'sm', 'base', 'md', 'lg', 'xl', '2xl'] as const
export const STACK_ALIGNMENTS = [
  'top start',
  'top center',
  'top end',
  'start',
  'center',
  'end',
  'bottom start',
  'bottom center',
  'bottom end',
  'stretch',
] as const

export const STACK_DIRECTIONS = ['row', 'column', 'row-reverse', 'column-reverse'] as const

export type StackLayout = (typeof STACK_LAYOUTS)[number]
export type StackSpace = (typeof STACK_SPACES)[number]
export type StackPadding = (typeof STACK_PADDINGS)[number]
export type StackAlignment = (typeof STACK_ALIGNMENTS)[number]
export type StackDirection = (typeof STACK_DIRECTIONS)[number]

export const LAYOUT_DIRECTION: Record<StackLayout, StackDirection> = {
  'horizontal': 'row',
  'vertical': 'column',
  'vertical-reverse': 'column-reverse',
  'horizontal-reverse': 'row-reverse',
}

export const resolveAlignClass = (align?: string, alignment?: string): string | undefined => {
  const value = alignment || align
  return value ? `align-${value.split(' ').join('-')}` : undefined
}

export const directionClasses = (direction?: StackDirection) => ({
  'as-row': direction === 'row',
  'as-col': direction === 'column',
  'as-row-reverse': direction === 'row-reverse',
  'as-col-reverse': direction === 'column-reverse',
})

export const warnDeprecatedProp = (warned: Set<string>, tag: string, prop: string, replacement: string) => {
  if (warned.has(prop)) return
  warned.add(prop)
  console.warn(`[${tag}] \`${prop}\` is deprecated. Use \`${replacement}\` instead. Removed in 1.0.0.`)
}
