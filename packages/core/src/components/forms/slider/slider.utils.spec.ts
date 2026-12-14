import { clampValue, decimalsFromStep, normalizeValue, resolveInitialValue, snapToStep } from './slider.utils'

describe('ds-slider', () => {
  describe('resolveInitialValue', () => {
    test('defaults to min when value is unset (NaN)', () => {
      expect(resolveInitialValue(NaN, 0)).toBe(0)
      expect(resolveInitialValue(NaN, 50)).toBe(50)
      expect(resolveInitialValue(NaN, -20)).toBe(-20)
    })

    test('keeps an explicitly provided value, including zero', () => {
      expect(resolveInitialValue(0, 50)).toBe(0)
      expect(resolveInitialValue(30, 50)).toBe(30)
      expect(resolveInitialValue(-5, 0)).toBe(-5)
    })
  })

  describe('clampValue', () => {
    test('keeps a value already inside [min, max]', () => {
      expect(clampValue(50, 0, 100)).toBe(50)
      expect(clampValue(0, 0, 100)).toBe(0)
      expect(clampValue(100, 0, 100)).toBe(100)
    })

    test('clamps a value below min up to min', () => {
      expect(clampValue(-10, 0, 100)).toBe(0)
    })

    test('clamps a value above max down to max', () => {
      expect(clampValue(150, 0, 100)).toBe(100)
    })

    test('supports negative ranges', () => {
      expect(clampValue(-75, -50, 50)).toBe(-50)
      expect(clampValue(0, -50, -10)).toBe(-10)
    })

    test('degrades sanely when min > max by using the effective range', () => {
      expect(clampValue(50, 100, 0)).toBe(50)
      expect(clampValue(150, 100, 0)).toBe(100)
      expect(clampValue(-10, 100, 0)).toBe(0)
    })
  })

  describe('decimalsFromStep', () => {
    test('returns 0 for an integer step', () => {
      expect(decimalsFromStep('1')).toBe(0)
      expect(decimalsFromStep('10')).toBe(0)
    })

    test('returns the number of decimal digits for a fractional step', () => {
      expect(decimalsFromStep('0.5')).toBe(1)
      expect(decimalsFromStep('0.25')).toBe(2)
      expect(decimalsFromStep('0.001')).toBe(3)
    })

    test('falls back to a fixed precision for continuous mode ("any")', () => {
      expect(decimalsFromStep('any')).toBe(2)
    })
  })

  describe('snapToStep', () => {
    test('rounds an off-step value to the nearest step counted from min', () => {
      expect(snapToStep(7.3, 0, 100, '1')).toBe(7)
      expect(snapToStep(7.5, 0, 100, '1')).toBe(8)
      expect(snapToStep(12, 5, 100, '10')).toBe(15)
    })

    test('keeps a value that is already on a step', () => {
      expect(snapToStep(40, 0, 100, '20')).toBe(40)
      expect(snapToStep(0.3, 0, 1, '0.1')).toBe(0.3)
    })

    test('allows max when it is not on the step grid, like noUiSlider', () => {
      expect(snapToStep(10, 0, 10, '4')).toBe(10)
      expect(snapToStep(9, 0, 10, '4')).toBe(8)
      expect(snapToStep(25, 0, 10, '4')).toBe(10)
      expect(snapToStep(0, 0, 10, '4')).toBe(0)
    })

    test('leaves the value untouched in continuous mode or for an invalid step', () => {
      expect(snapToStep(7.3, 0, 100, 'any')).toBe(7.3)
      expect(snapToStep(7.3, 0, 100, '0')).toBe(7.3)
      expect(snapToStep(7.3, 0, 100, 'abc')).toBe(7.3)
    })

    test('does not exceed max when float noise pushes the last step above it', () => {
      expect(snapToStep(0.3, 0, 0.3, '0.1')).toBe(0.3)
      expect(snapToStep(0.7, 0, 0.7, '0.1')).toBe(0.7)
    })

    test('counts steps with the precision of a fractional min', () => {
      expect(snapToStep(3, 0.5, 10, '1')).toBe(3.5)
      expect(snapToStep(38.55, 1.25, 38.64, '0.1')).toBe(38.55)
    })

    test('handles min > max and negative min', () => {
      expect(snapToStep(7.3, 100, 0, '1')).toBe(7)
      expect(snapToStep(-3.4, -10, 10, '2')).toBe(-4)
      expect(snapToStep(-50, -10, 10, '2')).toBe(-10)
    })

    test('is idempotent across a sample of configs', () => {
      const mins = [0, -10, 0.5, 1.25, -0.3, 100]
      const maxes = [0.3, 10, 38.64, 100, 0]
      const steps = ['1', '0.1', '0.25', '4', '0.05']
      const values = [-100, -3.4, 0, 0.3, 0.7, 3, 7.3, 55, 1000]
      for (const min of mins)
        for (const max of maxes)
          for (const step of steps)
            for (const value of values) {
              const once = snapToStep(value, min, max, step)
              expect(snapToStep(once, min, max, step)).toBe(once)
              expect(once).toBeGreaterThanOrEqual(Math.min(min, max))
              expect(once).toBeLessThanOrEqual(Math.max(min, max))
            }
    })
  })

  describe('normalizeValue', () => {
    test('clamps, then snaps', () => {
      expect(normalizeValue(150, 0, 100, '7')).toBe(100)
      expect(normalizeValue(-5, 3, 100, '10')).toBe(3)
      expect(normalizeValue(7.3, 0, 100, '1')).toBe(7)
    })

    test('keeps the value in continuous mode apart from clamping', () => {
      expect(normalizeValue(7.3, 0, 100, 'any')).toBe(7.3)
      expect(normalizeValue(300, 0, 100, 'any')).toBe(100)
    })
  })
})
