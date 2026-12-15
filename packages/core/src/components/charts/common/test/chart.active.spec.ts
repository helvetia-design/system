import { describe, expect, it } from 'vitest'
import { addActive, isActive, isInactive, removeActive } from '../chart.active'

describe('active entries', () => {
  const active = [{ name: 'A' }]

  it('adds an entry once and keeps the list identity when nothing changes', () => {
    expect(addActive(active, { name: 'B' })).toEqual([{ name: 'A' }, { name: 'B' }])
    expect(addActive(active, { name: 'A' })).toBe(active)
  })

  it('removes an entry and keeps the list identity when it is not active', () => {
    expect(removeActive(active, { name: 'A' })).toEqual([])
    expect(removeActive(active, { name: 'B' })).toBe(active)
  })

  it('marks other entries inactive only while something is active', () => {
    expect(isActive(active, 'A')).toBe(true)
    expect(isInactive(active, 'A')).toBe(false)
    expect(isInactive(active, 'B')).toBe(true)
    expect(isInactive([], 'B')).toBe(false)
  })
})
