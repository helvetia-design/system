import { describe, expect, it, vi } from 'vitest'
import { handleGridKey, readGridCell, tableScrolls } from '../chart.focus'

const cell = (attrs: Record<string, string>) => ({ getAttribute: (name: string) => attrs[name] ?? null })
const keyEvent = (key: string) => ({ key, preventDefault: vi.fn() }) as unknown as KeyboardEvent

describe('readGridCell', () => {
  it('reads the row and cell index of a grid cell', () => {
    const target = cell({ 'role': 'gridcell', 'data-row': '2', 'data-cell': '5' })
    expect(readGridCell({ target } as unknown as Event)).toEqual({ row: 2, cell: 5 })
  })

  it('takes row 0 when the cell has no row index', () => {
    const target = cell({ 'role': 'gridcell', 'data-cell': '1' })
    expect(readGridCell({ target } as unknown as Event)).toEqual({ row: 0, cell: 1 })
  })

  it('ignores other targets', () => {
    expect(readGridCell({ target: cell({ role: 'grid' }) } as unknown as Event)).toBeUndefined()
  })
})

describe('handleGridKey', () => {
  const focus = vi.fn()
  const root = { querySelector: vi.fn(() => ({ focus })) } as unknown as ShadowRoot

  it('selects on Enter and Space', () => {
    for (const key of ['Enter', ' ']) {
      const event = keyEvent(key)
      const actions = { select: vi.fn(), next: vi.fn(), onMove: vi.fn() }
      handleGridKey(event, root, actions)
      expect(actions.select).toHaveBeenCalledOnce()
      expect(actions.next).not.toHaveBeenCalled()
      expect(event.preventDefault).toHaveBeenCalled()
    }
  })

  it('moves the focus to the next cell', () => {
    const event = keyEvent('ArrowRight')
    const actions = { select: vi.fn(), next: vi.fn(() => '[data-cell="1"]'), onMove: vi.fn() }
    handleGridKey(event, root, actions)
    expect(actions.onMove).toHaveBeenCalledOnce()
    expect(root.querySelector).toHaveBeenCalledWith('[role="gridcell"][data-cell="1"]')
    expect(focus).toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('leaves other keys to the browser', () => {
    const event = keyEvent('Tab')
    const actions = { select: vi.fn(), next: vi.fn(() => undefined), onMove: vi.fn() }
    handleGridKey(event, root, actions)
    expect(actions.onMove).not.toHaveBeenCalled()
    expect(event.preventDefault).not.toHaveBeenCalled()
  })
})

describe('tableScrolls', () => {
  const wrap = (scrollWidth: number, clientWidth: number) => ({ scrollWidth, clientWidth }) as HTMLElement

  it('is true when the open table is wider than its wrapper', () => {
    expect(tableScrolls(wrap(500, 300), true, false)).toBe(true)
    expect(tableScrolls(wrap(300, 300), true, true)).toBe(false)
  })

  it('keeps the current value while the table is closed', () => {
    expect(tableScrolls(wrap(500, 300), false, false)).toBe(false)
    expect(tableScrolls(undefined, true, true)).toBe(true)
  })
})
