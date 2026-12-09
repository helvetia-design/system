import { nextRovingIndex, onActivationKey } from '../keyboard'

const keydown = (key: string) => new KeyboardEvent('keydown', { key, cancelable: true })

describe('nextRovingIndex', () => {
  test('should move to the first and last item with Home and End', () => {
    expect(nextRovingIndex(keydown('Home'), 4, 2, false)).toBe(0)
    expect(nextRovingIndex(keydown('End'), 4, 1, false)).toBe(3)
  })

  test('should move forward and back with ArrowRight and ArrowLeft when horizontal', () => {
    expect(nextRovingIndex(keydown('ArrowRight'), 4, 1, false)).toBe(2)
    expect(nextRovingIndex(keydown('ArrowLeft'), 4, 1, false)).toBe(0)
    expect(nextRovingIndex(keydown('ArrowDown'), 4, 1, false)).toBeUndefined()
  })

  test('should move forward and back with ArrowDown and ArrowUp when vertical', () => {
    expect(nextRovingIndex(keydown('ArrowDown'), 4, 1, true)).toBe(2)
    expect(nextRovingIndex(keydown('ArrowUp'), 4, 1, true)).toBe(0)
    expect(nextRovingIndex(keydown('ArrowRight'), 4, 1, true)).toBeUndefined()
  })

  test('should wrap around at both ends', () => {
    expect(nextRovingIndex(keydown('ArrowRight'), 4, 3, false)).toBe(0)
    expect(nextRovingIndex(keydown('ArrowLeft'), 4, 0, false)).toBe(3)
  })

  test('should accept the legacy arrow key names', () => {
    expect(nextRovingIndex(keydown('Right'), 4, 1, false)).toBe(2)
    expect(nextRovingIndex(keydown('Up'), 4, 1, true)).toBe(0)
  })

  test('should return undefined for other keys or an empty list', () => {
    expect(nextRovingIndex(keydown('Enter'), 4, 1, false)).toBeUndefined()
    expect(nextRovingIndex(keydown('Home'), 0, -1, false)).toBeUndefined()
  })
})

describe('onActivationKey', () => {
  test('should call the callback and prevent the default for Enter and Space', () => {
    ;['Enter', ' '].forEach(key => {
      const ev = keydown(key)
      const cb = vi.fn()
      onActivationKey(ev, cb)
      expect(cb).toHaveBeenCalledTimes(1)
      expect(ev.defaultPrevented).toBe(true)
    })
  })

  test('should ignore other keys', () => {
    const ev = keydown('a')
    const cb = vi.fn()
    onActivationKey(ev, cb)
    expect(cb).not.toHaveBeenCalled()
    expect(ev.defaultPrevented).toBe(false)
  })
})
