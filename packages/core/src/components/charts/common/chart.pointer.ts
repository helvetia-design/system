import { bisector } from 'd3-array'
import { hasValue, type Column, type SeriesModel } from './chart.series-model'

/** The hovered or focused x position of a series chart. */
export interface SeriesHover {
  column: number
  clientX: number
  clientY: number
  /** Index of the series whose point lies within the pointer radius, if any. */
  point?: number
  /** Index of the series whose point at this x is closest to the pointer. */
  nearest?: number
  /** The focused grid cell when the keyboard drives the tooltip. */
  cell?: Element
  /** Screen radius of the focus ring around the cell, the box the tooltip keeps clear of. */
  radius?: number
}

export interface SeriesHit {
  column: number
  /** Screen x of the column. */
  screenX: number
  point?: number
  nearest?: number
}

/**
 * The column nearest to the pointer and the series whose point in that column is nearest. Every series counts,
 * also one drawn under another, so a small value under a large area stays reachable. `point` is set within `radius`.
 */
export const hitTestSeries = (
  model: SeriesModel | undefined,
  svg: SVGElement | undefined,
  clientX: number,
  clientY: number,
  radius: number,
): SeriesHit | undefined => {
  if (!model || !svg || model.columns.length === 0) return undefined
  const rect = svg.getBoundingClientRect()
  if (rect.width === 0) return undefined
  const scale = model.width / rect.width
  const pointerX = (clientX - rect.left) * scale - model.plotLeft
  const column = bisector<Column, number>(entry => entry.x).center(model.columns, pointerX)
  const pointerY = (clientY - rect.top) * scale - model.plotTop
  const screenX = rect.left + (model.plotLeft + model.columns[column].x) / scale

  let nearest: number | undefined
  let nearestDistance = Infinity
  model.lookup.forEach((items, index) => {
    const item = items.get(model.columns[column].key)
    if (!hasValue(item)) return
    const distance = Math.hypot(model.columns[column].x - pointerX, model.yScale(item.value) - pointerY)
    if (distance < nearestDistance) {
      nearest = index
      nearestDistance = distance
    }
  })
  const point = nearestDistance <= radius ? nearest : undefined
  return { column, screenX, point, nearest }
}

/** True while the pointer crosses the gap between the column and the tooltip, so the tooltip stays reachable. */
export const isHeadingToTooltip = (
  tooltip: HTMLElement | undefined,
  clientX: number,
  clientY: number,
  from: SeriesHover,
): boolean => {
  if (!tooltip || tooltip.hidden) return false
  const rect = tooltip.getBoundingClientRect()
  if (clientY < rect.top || clientY > rect.bottom) return false
  if (rect.left >= from.clientX) return clientX >= from.clientX && clientX < rect.left
  return clientX <= from.clientX && clientX > rect.right
}

/**
 * What a pointer position does to the hover: `keep` leaves it while the pointer heads to the tooltip, `follow`
 * keeps the hover and moves the tooltip to the new `clientY`, and a hover object replaces it.
 */
export const resolvePointerHover = (
  previous: SeriesHover | undefined,
  hit: SeriesHit,
  clientX: number,
  clientY: number,
  tooltip: HTMLElement | undefined,
): 'keep' | 'follow' | SeriesHover => {
  if (
    previous &&
    !previous.cell &&
    previous.column !== hit.column &&
    isHeadingToTooltip(tooltip, clientX, clientY, previous)
  )
    return 'keep'
  if (
    previous &&
    !previous.cell &&
    previous.column === hit.column &&
    previous.point === hit.point &&
    previous.nearest === hit.nearest
  )
    return 'follow'
  return { column: hit.column, clientX: hit.screenX, clientY, point: hit.point, nearest: hit.nearest }
}
