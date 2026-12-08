import { symbol, symbolCircle, symbolDiamond, symbolSquare, symbolTriangle, type SymbolType } from 'd3-shape'
import type { ChartMarker } from './chart.colors'

const MARKER_TYPES: Record<ChartMarker, SymbolType> = {
  circle: symbolCircle,
  square: symbolSquare,
  triangle: symbolTriangle,
  diamond: symbolDiamond,
}

/** Distance from the centre to the farthest point of each shape, as a factor of `size` (d3 symbol geometry). */
const MARKER_EXTENT: Record<ChartMarker, number> = {
  circle: 1 / Math.sqrt(Math.PI),
  square: Math.SQRT1_2,
  triangle: 2 / Math.sqrt(3 * Math.sqrt(3)),
  diamond: 1 / Math.sqrt(2 * Math.tan(Math.PI / 6)),
}

/** SVG path of a marker centred on the origin. `size` is the square root of the symbol area in px, not its width. */
export const getMarkerPath = (marker: ChartMarker, size: number): string =>
  symbol()
    .type(MARKER_TYPES[marker])
    .size(size * size)() ?? ''

/** Radius of the smallest circle around the marker centred on the origin. */
export const getMarkerExtent = (marker: ChartMarker, size: number): number => MARKER_EXTENT[marker] * size
