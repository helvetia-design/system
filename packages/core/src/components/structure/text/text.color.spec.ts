import { resolveTextColor } from './text.color'

describe('ds-text', () => {
  describe('resolveTextColor', () => {
    test('paints disabled and ignores color and invalid', () => {
      expect(resolveTextColor({ disabled: true, invalid: true, color: 'primary' })).toBe('disabled')
    })

    test('paints inverted-disabled when disabled and inverted are combined', () => {
      expect(resolveTextColor({ disabled: true, invalid: true, inverted: true, color: 'primary' })).toBe(
        'inverted-disabled',
      )
    })

    test('paints invalid as danger and ignores color', () => {
      expect(resolveTextColor({ invalid: true, color: 'primary' })).toBe('danger')
    })

    test('paints inverted-danger when invalid and inverted are combined, readable on dark', () => {
      expect(resolveTextColor({ invalid: true, inverted: true, color: 'primary' })).toBe('inverted-danger')
    })

    test('paints inverted and ignores color', () => {
      expect(resolveTextColor({ inverted: true, color: 'primary' })).toBe('inverted')
    })

    test('paints the given color, including info', () => {
      expect(resolveTextColor({ color: 'primary' })).toBe('primary')
      expect(resolveTextColor({ color: 'info' })).toBe('info')
      expect(resolveTextColor({ color: 'inverted' })).toBe('inverted')
    })

    test('paints nothing when color is omitted or empty and no state is set', () => {
      expect(resolveTextColor({})).toBeUndefined()
      expect(resolveTextColor({ color: '', disabled: false, invalid: false, inverted: false })).toBeUndefined()
    })
  })
})
