import { Build } from '@stencil/core'
import type { TextMeasurer } from './chart.ticks'

const AVERAGE_CHAR_EM = 0.6

/**
 * Measures text with one shared canvas in the browser. Without a canvas (server rendering, jsdom) it
 * estimates the width as `characters × 0.6em`, so layouts stay close and settle after hydration.
 */
export const createTextMeasurer = (fontSizePx: number, fontFamily: string, fontWeight = '400'): TextMeasurer => {
  const estimate: TextMeasurer = text => text.length * fontSizePx * AVERAGE_CHAR_EM
  if (!Build.isBrowser) return estimate
  let context: CanvasRenderingContext2D | null = null
  try {
    context = document.createElement('canvas').getContext('2d')
  } catch {
    context = null
  }
  if (!context) return estimate
  context.font = `${fontWeight} ${fontSizePx}px ${fontFamily}`
  const canvas = context
  return text => canvas.measureText(text).width
}
