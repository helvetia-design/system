'use client'

import { ComponentProps, ComponentRef, forwardRef } from 'react'
import { DsMenu } from '../generated/components'

export type MenuProps = ComponentProps<typeof DsMenu> & {
  /**
   * Fired whenever the menu opens or closes itself (trigger click, a keyboard shortcut,
   * selecting an item, Escape, Tab, or an outside click), with `true`/`false` for the new state.
   * Use it to keep a controlled `open` prop in sync, same as `Modal`'s `onOpenChange` — a plain
   * `<DsMenu open={isOpen}>` cannot otherwise notice the menu closed itself.
   */
  onOpenChange?: (open: boolean) => void
}

export const Menu = forwardRef<ComponentRef<typeof DsMenu>, MenuProps>(function Menu(
  { onOpenChange, onDsDidPresent, onDsDidDismiss, ...props },
  ref,
) {
  return (
    <DsMenu
      {...props}
      ref={ref}
      onDsDidPresent={(event: Parameters<NonNullable<typeof onDsDidPresent>>[0]) => {
        onOpenChange?.(true)
        onDsDidPresent?.(event)
      }}
      onDsDidDismiss={(event: Parameters<NonNullable<typeof onDsDidDismiss>>[0]) => {
        onOpenChange?.(false)
        onDsDidDismiss?.(event)
      }}
    />
  )
})
