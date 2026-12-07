import { motionDurationMs, prefersReducedMotion, scrollBehavior } from '../motion'

const mockReducedMotion = (reduce: boolean) => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query === '(prefers-reduced-motion: reduce)',
    media: query,
  })) as unknown as typeof window.matchMedia
}

describe('motionDurationMs', () => {
  afterEach(() => document.documentElement.style.removeProperty('--ds-alias-motion-duration-moderate'))

  test.each([
    ['300ms', 300],
    ['0.3s', 300],
    [' 100ms ', 100],
    ['', 0],
  ])('reads %j as %i ms', (value, expected) => {
    document.documentElement.style.setProperty('--ds-alias-motion-duration-moderate', value)
    expect(motionDurationMs(document.documentElement, 'moderate')).toBe(expected)
  })

  test('reads a custom property when given one', () => {
    document.documentElement.style.setProperty('--_x', '0.2s')
    expect(motionDurationMs(document.documentElement, '--_x')).toBe(200)
    document.documentElement.style.removeProperty('--_x')
  })

  test('returns 0 on the server (no window)', () => {
    vi.stubGlobal('window', undefined)
    expect(motionDurationMs(document.documentElement, 'moderate')).toBe(0)
    vi.unstubAllGlobals()
  })

  test('returns 0 when the token is not loaded', () => {
    expect(motionDurationMs(document.body, 'slow')).toBe(0)
  })

  test('returns 0 for an unparseable value instead of NaN', () => {
    document.documentElement.style.setProperty('--ds-alias-motion-duration-moderate', 'var(--missing)')
    expect(motionDurationMs(document.documentElement, 'moderate')).toBe(0)
  })
})

describe('prefersReducedMotion / scrollBehavior', () => {
  const original = window.matchMedia
  afterEach(() => (window.matchMedia = original))

  test('reduce → true and auto scroll', () => {
    mockReducedMotion(true)
    expect(prefersReducedMotion()).toBe(true)
    expect(scrollBehavior()).toBe('auto')
  })

  test('no-preference → false and smooth scroll', () => {
    mockReducedMotion(false)
    expect(prefersReducedMotion()).toBe(false)
    expect(scrollBehavior()).toBe('smooth')
  })

  test('without matchMedia (SSR, old engines) → no reduce', () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia
    expect(prefersReducedMotion()).toBe(false)
    expect(scrollBehavior()).toBe('smooth')
  })
})
