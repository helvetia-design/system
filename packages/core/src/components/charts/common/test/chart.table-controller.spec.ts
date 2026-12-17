import { describe, expect, it, vi } from 'vitest'
import { ChartTableController } from '../chart.table-controller'

describe('ChartTableController', () => {
  it('re-renders when the open state changes', () => {
    const update = vi.fn()
    const table = new ChartTableController(update)
    table.setOpen(false)
    expect(update).not.toHaveBeenCalled()
    table.toggle()
    expect(table.open).toBe(true)
    table.toggle()
    expect(table.open).toBe(false)
    expect(update).toHaveBeenCalledTimes(2)
  })

  it('re-renders when the table starts or stops scrolling', () => {
    const update = vi.fn()
    const table = new ChartTableController(update)
    table.setOpen(true)
    table.wrapRef({ scrollWidth: 500, clientWidth: 300 } as HTMLDivElement)
    table.syncScroll()
    table.syncScroll()
    expect(table.scrolls).toBe(true)
    expect(update).toHaveBeenCalledTimes(2)
  })
})
