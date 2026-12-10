import {
  getDecimalSeparator,
  getThousandSeparator,
  formatLocaleNumber,
  parseLocaleNumber,
  toNumberLocale,
} from '../number'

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

  describe.skip('getThousandSeparator', () => {
    test('should return the correct thousand separator in the given locale', () => {
      expect(getThousandSeparator()).toBe('’')
    })
  })

  describe.skip('formatLocaleNumber', () => {
    test('should format the number into the given locale', () => {
      expect(formatLocaleNumber(1000.4231, 2)).toBe('1’000.42')
      expect(formatLocaleNumber(1000.42)).toBe('1’000.42')
    })
  })

  describe.skip('parseLocaleNumber', () => {
    test('should parse the locale number into the native number', () => {
      expect(parseLocaleNumber('1’000.42')).toBe(1000.42)
      expect(parseLocaleNumber('')).toBe(NaN)
      expect(parseLocaleNumber('-1')).toBe(-1)
    })
  })
})
