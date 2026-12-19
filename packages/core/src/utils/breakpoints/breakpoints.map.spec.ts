import { describe, expect, it } from 'vitest'
import { BREAKPOINTS_MAP } from './breakpoints.map'

const win = (innerWidth: number) => ({ innerWidth }) as Window

describe('BREAKPOINTS_MAP', () => {
  it('treats 767px as mobile and 768px as tablet', () => {
    expect(BREAKPOINTS_MAP.mobile(win(767))).toBe(true)
    expect(BREAKPOINTS_MAP.tablet(win(767))).toBe(false)
    expect(BREAKPOINTS_MAP.mobile(win(768))).toBe(false)
    expect(BREAKPOINTS_MAP.tablet(win(768))).toBe(true)
  })

  it('keeps tablet up to 1023px and desktop from 1024px', () => {
    expect(BREAKPOINTS_MAP.tablet(win(1023))).toBe(true)
    expect(BREAKPOINTS_MAP.desktop(win(1024))).toBe(true)
  })

  it.each([
    ['md', 768],
    ['lg', 1024],
    ['xl', 1600],
  ] as const)('%s starts at %ipx', (key, width) => {
    expect(BREAKPOINTS_MAP[key](win(width - 1))).toBe(false)
    expect(BREAKPOINTS_MAP[key](win(width))).toBe(true)
  })

  it('sm is always on', () => {
    expect(BREAKPOINTS_MAP.sm(win(0))).toBe(true)
  })
})
