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
})
