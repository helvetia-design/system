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
  type CurveFactory,
  type CurveFactoryLineOnly,
} from 'd3-shape'
import type { ChartCurve } from './chart.interfaces'

export type ChartCurveFactory = CurveFactory | CurveFactoryLineOnly

const CURVE_FACTORIES: Record<ChartCurve, ChartCurveFactory> = {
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

export const toCurveFactory = (name: string, warn?: (message: string) => void): ChartCurveFactory => {
  const factory = CURVE_FACTORIES[name as ChartCurve]
  if (factory) return factory
  warn?.(`unknown curve "${name}", using "linear"`)
  return curveLinear
}

/** `bundle` draws lines only, so a band that follows it uses the straight segments instead. */
export const toAreaCurveFactory = (name: string, warn?: (message: string) => void): CurveFactory => {
  const factory = name === 'bundle' ? curveLinear : toCurveFactory(name, warn)
  return factory as CurveFactory
}
