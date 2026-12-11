import {
  getDecimalSeparator,
  getThousandSeparator,
  formatLocaleNumber,
  parseLocaleNumber,
  toNumberLocale,
} from '../number'

// ICU versions differ in the de-CH group separator: U+2019 or an ASCII apostrophe.
const DE_CH_GROUP = /^[’']$/

describe('number', () => {
  describe('toNumberLocale', () => {
    test('maps fr-CH to de-CH and leaves other locales alone', () => {
      expect(toNumberLocale('fr-CH')).toBe('de-CH')
      expect(toNumberLocale('de-CH')).toBe('de-CH')
      expect(toNumberLocale('en-US')).toBe('en-US')
    })
  })

  describe('getDecimalSeparator', () => {
    test('should return the correct decimal separator in the given locale', () => {
      expect(getDecimalSeparator()).toBe('.')
    })
  })

  describe('getThousandSeparator', () => {
    test('should return the correct thousand separator in the given locale', () => {
      expect(getThousandSeparator()).toMatch(DE_CH_GROUP)
    })
  })

  describe('formatLocaleNumber', () => {
    test('should format the number into the given locale', () => {
      expect(formatLocaleNumber(1000.4231, 2)).toMatch(/^1[’']000\.42$/)
      expect(formatLocaleNumber(1000.42)).toMatch(/^1[’']000\.42$/)
    })
  })

  describe('parseLocaleNumber', () => {
    test('should parse the locale number into the native number', () => {
      expect(parseLocaleNumber(formatLocaleNumber(1000.42))).toBe(1000.42)
      expect(parseLocaleNumber('')).toBe(NaN)
      expect(parseLocaleNumber('-1')).toBe(-1)
    })
  })

  describe('with a configured de-DE locale', () => {
    beforeEach(() => {
      ;(window as any).DesignSystem = { config: { locale: 'de-DE' } }
    })
    afterEach(() => {
      delete (window as any).DesignSystem
    })

    test('should use the de-DE separators', () => {
      expect(getDecimalSeparator()).toBe(',')
      expect(getThousandSeparator()).toBe('.')
      expect(formatLocaleNumber(1000.4231, 2)).toBe('1.000,42')
      expect(parseLocaleNumber('1.000,42')).toBe(1000.42)
    })
  })
})
