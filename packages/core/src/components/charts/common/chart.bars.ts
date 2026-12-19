export type BarOrientation = 'vertical' | 'horizontal'
export type BarEnd = 'top' | 'bottom' | 'left' | 'right'

export interface BarRect {
  x: number
  y: number
  width: number
  height: number
  /** The side where the value ends. The opposite side sits on the zero line. */
  end: BarEnd
}

/**
 * The rectangle of a bar from the value `from` to the value `to`, where `to` is the value end.
 * `bandStart` and `band` place it on the category axis.
 */
export const getBarSpanRect = (
  from: number,
  to: number,
  bandStart: number,
  band: number,
  scale: (value: number) => number,
  orientation: BarOrientation,
): BarRect => {
  const base = scale(from)
  const end = scale(to)
  const start = Math.min(base, end)
  const length = Math.abs(end - base)
  if (orientation === 'horizontal') {
    return { x: start, y: bandStart, width: length, height: band, end: to < from ? 'left' : 'right' }
  }
  return { x: bandStart, y: start, width: band, height: length, end: to < from ? 'bottom' : 'top' }
}

/** The rectangle of a bar from the zero line to its value. */
export const getBarRect = (
  value: number,
  bandStart: number,
  band: number,
  scale: (value: number) => number,
  orientation: BarOrientation,
): BarRect => getBarSpanRect(0, value, bandStart, band, scale, orientation)

/** SVG path of a bar with the two corners at its value end rounded. SVG `rect` can only round all four. */
export const getBarPath = (rect: BarRect, radius: number): string => {
  const { x, y, width, height, end } = rect
  const vertical = end === 'top' || end === 'bottom'
  const thickness = vertical ? width : height
  const length = vertical ? height : width
  if (length <= 0 || thickness <= 0) return ''
  const r = Math.max(0, Math.min(radius, thickness / 2, length))
  const right = x + width
  const bottom = y + height
  if (r === 0) return `M${x},${y}H${right}V${bottom}H${x}Z`
  const arc = (sweep: 0 | 1, toX: number, toY: number) => `A${r},${r} 0 0 ${sweep} ${toX},${toY}`
  switch (end) {
    case 'top':
      return `M${x},${bottom}V${y + r}${arc(1, x + r, y)}H${right - r}${arc(1, right, y + r)}V${bottom}Z`
    case 'bottom':
      return `M${x},${y}V${bottom - r}${arc(0, x + r, bottom)}H${right - r}${arc(0, right, bottom - r)}V${y}Z`
    case 'right':
      return `M${x},${y}H${right - r}${arc(1, right, y + r)}V${bottom - r}${arc(1, right - r, bottom)}H${x}Z`
    default:
      return `M${right},${y}H${x + r}${arc(0, x, y + r)}V${bottom - r}${arc(0, x + r, bottom)}H${right}Z`
  }
}
