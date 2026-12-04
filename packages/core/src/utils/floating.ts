import {
  computePosition,
  type ComputePositionReturn,
  type Middleware,
  type Placement,
  type ReferenceElement,
} from '@floating-ui/dom'

export interface PositionFloatingOptions {
  placement: Placement
  /** Applied in the given order. `undefined` and `false` entries are skipped. */
  middleware?: Array<Middleware | undefined | false>
}

/**
 * Positions a floating element next to its reference with the fixed strategy and writes `left`, `top` and `data-placement`.
 */
export async function positionFloating(
  reference: ReferenceElement,
  floating: HTMLElement,
  { placement, middleware = [] }: PositionFloatingOptions,
): Promise<ComputePositionReturn> {
  const position = await computePosition(reference, floating, {
    placement,
    strategy: 'fixed',
    middleware: middleware.filter((entry): entry is Middleware => !!entry),
  })

  Object.assign(floating.style, { left: `${position.x}px`, top: `${position.y}px` })
  floating.dataset['placement'] = position.placement.split('-')[0]

  return position
}
