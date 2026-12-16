import { DsBreakpointsUtil } from './breakpoints'

// Fake matchMedia: parses `(width >= Nem)` against a viewport width (1em = 16px).
function setViewport(width: number, withMatchMedia = true) {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true })
  window.matchMedia = (
    withMatchMedia
      ? (query: string) => ({ matches: width >= parseFloat(query.match(/>=\s*([\d.]+)em/)![1]) * 16 })
      : undefined
  ) as any
}

const detect = () => new DsBreakpointsUtil().toObject()

describe('breakpoints', () => {
  test('767px is mobile, not md', () => {
    setViewport(767)
    expect(detect()).toMatchObject({ md: false, lg: false, xl: false, mobile: true, tablet: false, touch: true })
  })

  test('768px is md and tablet', () => {
    setViewport(768)
    expect(detect()).toMatchObject({ md: true, lg: false, mobile: false, tablet: true, touch: true, desktop: false })
  })

  test('1024px is lg and desktop', () => {
    setViewport(1024)
    expect(detect()).toMatchObject({ md: true, lg: true, xl: false, tablet: false, touch: false, desktop: true })
  })

  test('1440px is deprecated desktopXl but not yet xl', () => {
    setViewport(1440)
    expect(detect()).toMatchObject({ md: true, lg: true, xl: false, desktopXl: true })
  })

  test('1600px is xl', () => {
    setViewport(1600)
    expect(detect()).toMatchObject({ md: true, lg: true, xl: true, desktopXl: true })
  })

  test('falls back to innerWidth without matchMedia', () => {
    setViewport(1024, false)
    expect(() => detect()).not.toThrow()
    expect(detect()).toMatchObject({ md: true, lg: true, xl: false })
  })

  test('falls back to innerWidth when matchMedia never matches (Stencil SSR mock window)', () => {
    setViewport(1366, false)
    window.matchMedia = (() => ({ matches: false })) as any
    expect(detect()).toMatchObject({ md: true, lg: true, xl: false, touch: false, desktop: true })
  })
})
