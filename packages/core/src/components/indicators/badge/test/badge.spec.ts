import { formatBadgeValue, isBadgeDot, needsLabelWarning } from '../badge.util'

describe('badge defaults (seam 1)', () => {
  it('is a dot when there is no value and no icon', () => {
    expect(isBadgeDot(undefined, '', undefined)).toBe(true)
    expect(isBadgeDot('', '', undefined)).toBe(true)
  })
  it('is not a dot with a value, an icon or the done color', () => {
    expect(isBadgeDot(3, '', undefined)).toBe(false)
    expect(isBadgeDot(undefined, 'bell', undefined)).toBe(false)
    expect(isBadgeDot(undefined, '', 'done')).toBe(false)
  })
})

describe('badge value and max (seam 2)', () => {
  it('shows the number as-is up to max', () => {
    expect(formatBadgeValue(99, 99)).toBe('99')
    expect(formatBadgeValue(0, 99)).toBe('0')
  })
  it('caps a number above max', () => {
    expect(formatBadgeValue(150, 99)).toBe('99+')
    expect(formatBadgeValue(10, 9)).toBe('9+')
  })
  it('treats a numeric attribute string as a number', () => {
    expect(formatBadgeValue('150', 99)).toBe('99+')
  })
  it('leaves strings untouched', () => {
    expect(formatBadgeValue('New', 99)).toBe('New')
  })
  it('is empty without a value', () => {
    expect(formatBadgeValue(undefined, 99)).toBe('')
  })
})

describe('badge number format', () => {
  it('formats numbers with the DS locale', () => {
    expect(formatBadgeValue(1250, 9999, 'de')).toBe('1.250')
    expect(formatBadgeValue(1250, 9999, 'en')).toBe('1,250')
  })
  it('formats the cap too', () => {
    expect(formatBadgeValue(5000, 1000, 'de')).toBe('1.000+')
  })
})

describe('badge missing label warning (seam 3)', () => {
  it('warns for a number without a label', () => {
    expect(needsLabelWarning(3, '', false)).toBe(true)
  })
  it('warns for a numeric attribute string without a label', () => {
    expect(needsLabelWarning('3', '', false)).toBe(true)
  })
  it('warns for a dot, an icon-only or a done badge without a label (no value)', () => {
    expect(needsLabelWarning(undefined, '', false)).toBe(true)
  })
  it('warns for a step without a value even in an ordered list', () => {
    expect(needsLabelWarning(undefined, '', true)).toBe(true)
  })
  it('does not warn with a label', () => {
    expect(needsLabelWarning(3, 'unread', false)).toBe(false)
    expect(needsLabelWarning(undefined, 'Unread', false)).toBe(false)
  })
  it('does not warn for a text value (it is the visible content) or a numbered list step', () => {
    expect(needsLabelWarning('New', '', false)).toBe(false)
    expect(needsLabelWarning(3, '', true)).toBe(false)
  })
})
