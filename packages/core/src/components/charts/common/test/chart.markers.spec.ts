import { describe, expect, it } from 'vitest'
import { CHART_MARKERS, getSeriesStyle } from '../chart.colors'
import { getMarkerExtent, getMarkerPath } from '../chart.markers'

const points = (path: string): [number, number][] =>
  [...path.matchAll(/(-?\d+(?:\.\d+)?(?:e-?\d+)?),(-?\d+(?:\.\d+)?(?:e-?\d+)?)/g)].map(match => [
    Number(match[1]),
    Number(match[2]),
  ])

describe('chart markers (gate decision 7)', () => {
  it('draws a different shape for each marker', () => {
    const paths = CHART_MARKERS.map(marker => getMarkerPath(marker, 8))
    expect(new Set(paths).size).toBe(CHART_MARKERS.length)
  })

  it('gives series 1 to 4 four different shapes', () => {
    const shapes = [0, 1, 2, 3].map(index => getSeriesStyle(index).marker)
    expect(new Set(shapes).size).toBe(4)
  })

  it('grows the path with the size', () => {
    expect(getMarkerPath('square', 16)).not.toBe(getMarkerPath('square', 8))
  })

  it('reports the radius of the farthest point of the corner shapes', () => {
    for (const marker of ['square', 'triangle', 'diamond'] as const) {
      const farthest = Math.max(...points(getMarkerPath(marker, 8)).map(([x, y]) => Math.hypot(x, y)))
      expect(getMarkerExtent(marker, 8)).toBeCloseTo(farthest, 1)
    }
  })

  it('reports the radius of the circle', () => {
    const radius = Number(/A(\d+(?:\.\d+)?)/.exec(getMarkerPath('circle', 8))?.[1])
    expect(getMarkerExtent('circle', 8)).toBeCloseTo(radius, 1)
  })

  it('scales the extent with the size', () => {
    expect(getMarkerExtent('diamond', 16)).toBeCloseTo(getMarkerExtent('diamond', 8) * 2, 5)
  })
})
