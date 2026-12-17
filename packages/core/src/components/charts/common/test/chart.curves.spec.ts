import { describe, expect, it, vi } from 'vitest'
import {
  area,
  curveBasis,
  curveBumpX,
  curveBundle,
  curveCardinal,
  curveCatmullRom,
  curveLinear,
  curveMonotoneX,
  curveNatural,
  curveStep,
  curveStepAfter,
  curveStepBefore,
} from 'd3-shape'
import { toAreaCurveFactory, toCurveFactory } from '../chart.curves'
import { CHART_CURVES } from '../chart.interfaces'

const expected = {
  'linear': curveLinear,
  'basis': curveBasis,
  'bump-x': curveBumpX,
  'bundle': curveBundle,
  'cardinal': curveCardinal,
  'catmull-rom': curveCatmullRom,
  'monotone-x': curveMonotoneX,
  'natural': curveNatural,
  'step': curveStep,
  'step-after': curveStepAfter,
  'step-before': curveStepBefore,
}

describe('curve mapping', () => {
  it.each(CHART_CURVES)('maps %s to its d3 factory', name => {
    expect(toCurveFactory(name)).toBe(expected[name])
  })

  it('falls back to linear and warns for an unknown curve', () => {
    const warn = vi.fn()
    expect(toCurveFactory('wobbly', warn)).toBe(curveLinear)
    expect(warn).toHaveBeenCalledTimes(1)
  })

  it('uses linear for the band of a bundle curve', () => {
    expect(toAreaCurveFactory('bundle')).toBe(curveLinear)
    const band = area<number>()
      .x(value => value)
      .y0(0)
      .y1(value => value)
      .curve(toAreaCurveFactory('bundle'))
    expect(() => band([1, 2, 3])).not.toThrow()
  })
})
