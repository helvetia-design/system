import { act, useState, type ReactNode } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { render } from '../test/render'
import { Menu } from './menu'

const presentEvent = { type: 'dsDidPresent' }
const dismissEvent = { type: 'dsDidDismiss' }

vi.mock('../generated/components', () => ({
  DsMenu: ({
    onDsDidPresent,
    onDsDidDismiss,
    children,
    open,
  }: {
    onDsDidPresent?: (event: unknown) => void
    onDsDidDismiss?: (event: unknown) => void
    children?: ReactNode
    open?: boolean
  }) => (
    <div data-testid="ds-menu" data-open={String(open)}>
      <button type="button" data-testid="present" onClick={() => onDsDidPresent?.(presentEvent)}>
        present
      </button>
      <button type="button" data-testid="dismiss" onClick={() => onDsDidDismiss?.(dismissEvent)}>
        dismiss
      </button>
      {children}
    </div>
  ),
}))

describe('Menu', () => {
  test('notifies the consumer when the menu opens itself', () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <span data-testid="open-state">{String(open)}</span>
          <Menu open={open} onOpenChange={setOpen} />
        </>
      )
    }

    const { container, unmount } = render(<Harness />)
    expect(container.querySelector('[data-testid="open-state"]')?.textContent).toBe('false')

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="present"]')?.click()
    })

    expect(container.querySelector('[data-testid="open-state"]')?.textContent).toBe('true')
    unmount()
  })

  test('notifies the consumer when the menu dismisses itself', () => {
    function Harness() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <span data-testid="open-state">{String(open)}</span>
          <Menu open={open} onOpenChange={setOpen} />
        </>
      )
    }

    const { container, unmount } = render(<Harness />)
    expect(container.querySelector('[data-testid="open-state"]')?.textContent).toBe('true')

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="dismiss"]')?.click()
    })

    expect(container.querySelector('[data-testid="open-state"]')?.textContent).toBe('false')
    unmount()
  })

  test('still forwards onDsDidPresent and onDsDidDismiss to the consumer', () => {
    const onDsDidPresent = vi.fn()
    const onDsDidDismiss = vi.fn()
    const { container, unmount } = render(<Menu onDsDidPresent={onDsDidPresent} onDsDidDismiss={onDsDidDismiss} />)

    act(() => {
      container.querySelector<HTMLButtonElement>('[data-testid="present"]')?.click()
      container.querySelector<HTMLButtonElement>('[data-testid="dismiss"]')?.click()
    })

    expect(onDsDidPresent).toHaveBeenCalledTimes(1)
    expect(onDsDidPresent).toHaveBeenCalledWith(presentEvent)
    expect(onDsDidDismiss).toHaveBeenCalledTimes(1)
    expect(onDsDidDismiss).toHaveBeenCalledWith(dismissEvent)
    unmount()
  })

  test('renders slotted children', () => {
    const { container, unmount } = render(
      <Menu>
        <span data-testid="child">Item</span>
      </Menu>,
    )

    expect(container.querySelector('[data-testid="child"]')?.textContent).toBe('Item')
    unmount()
  })
})
