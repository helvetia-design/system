import { describe, expect, it, vi } from 'vitest'
import {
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
import { toCurveFactory } from '../chart.curves'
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

describe('curve mapping (S5)', () => {
  it.each(CHART_CURVES)('maps %s to its d3 factory', name => {
    expect(toCurveFactory(name)).toBe(expected[name])
  })

  it('falls back to linear and warns for an unknown curve', () => {
    const warn = vi.fn()
    expect(toCurveFactory('wobbly', warn)).toBe(curveLinear)
    expect(warn).toHaveBeenCalledTimes(1)
  })
})
