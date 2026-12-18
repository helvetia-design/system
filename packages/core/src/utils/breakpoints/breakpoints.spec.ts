import { DsBreakpointsUtil } from './breakpoints'
import { DsBreakpointSubject } from './breakpoints.subject'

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
  test('767px is below md', () => {
    setViewport(767)
    expect(detect()).toEqual({ md: false, lg: false, xl: false })
  })

  test('768px is md', () => {
    setViewport(768)
    expect(detect()).toEqual({ md: true, lg: false, xl: false })
  })

  test('1024px is lg', () => {
    setViewport(1024)
    expect(detect()).toEqual({ md: true, lg: true, xl: false })
  })

  test('1599px is not yet xl', () => {
    setViewport(1599)
    expect(detect()).toEqual({ md: true, lg: true, xl: false })
  })

  test('1600px is xl', () => {
    setViewport(1600)
    expect(detect()).toEqual({ md: true, lg: true, xl: true })
  })

  test('falls back to innerWidth without matchMedia', () => {
    setViewport(1024, false)
    expect(() => detect()).not.toThrow()
    expect(detect()).toEqual({ md: true, lg: true, xl: false })
  })

  test('falls back to innerWidth when matchMedia never matches (Stencil SSR mock window)', () => {
    setViewport(1366, false)
    window.matchMedia = (() => ({ matches: false })) as any
    expect(detect()).toEqual({ md: true, lg: true, xl: false })
  })
})

describe('DsBreakpointSubject.attach', () => {
  test('tells an observer attached below md the current all-false state at once', () => {
    setViewport(767)
    const subject = new DsBreakpointSubject()
    const observer = { listenToBreakpoint: vi.fn() }
    subject.attach(observer)
    expect(observer.listenToBreakpoint).toHaveBeenCalledWith({ md: false, lg: false, xl: false })
  })
})
