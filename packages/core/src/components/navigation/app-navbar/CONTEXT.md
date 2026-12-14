# App navbar (ds-app-navbar)

Application header with brand, title, inline menu and actions. When the menu does not fit, it
moves into a sidebar that the hamburger button opens. Website headers are out of scope: ADR-0026
reserves `ds-web-navbar` for them (not built yet).

## Public API

**Props**

- `open: boolean` (default `false`, reflected). `true` opens the sidebar, `false` closes it.
  The component sets `open` to `false` when Escape, the backdrop or a link click closes the
  sidebar. Consumers that hold `open` in framework state must update it from `dsMenuCloseEnd`,
  or the sidebar reopens on the next re-render.
- `light: boolean` (default `false`). Light color scheme (`is-light` host class).
- `container: 'default' | 'fluid' | 'compact'`. Max width of the inner `#container`, matching
  the `ds-container` sizes.

**Methods:** `toggleSidebar()`, `openSidebar()`, `closeSidebar()`, all `Promise<void>`.

**Events:** `dsMenuOpenStart`, `dsMenuOpenEnd`, `dsMenuCloseStart`, `dsMenuCloseEnd`.

**Slots:** `brand`, `title`, `menu-start`, `menu-end`, `actions`. Links are native `<a>`
elements from the consumer.

**Parts:** none rendered yet. The JSDoc lists `nav`, `hamburger` and `sidebar`, but the template sets
only ids.

## Sidebar mode

The navbar is in sidebar mode (`is-sidebar-mode` host class) when either is true:

- the viewport is at the touch breakpoint (`@ListenToBreakpoints()`, `breakpoints.touch`), or
- the inline content overflows `#container` (`@ListenToResize()`).

Overflow uses a 100px hysteresis. The navbar stores the width at which the content first
overflowed. Sidebar mode ends only when `#container` grows more than 100px beyond that width.
This stops the navbar from flipping between modes around the threshold.

In sidebar mode the inline `#menu` is not rendered. The `menu-start` and `menu-end` slots render
inside the sidebar instead, and the hamburger button appears next to the actions.

## Sidebar

```html
<aside id="sidebar" role="dialog" aria-modal="true" aria-label="{navigationMenu}">
  <div id="sidebar-backdrop"></div>
  <div id="sidebar-panel" tabindex="-1">
    <div id="sidebar-content">
      <div id="sidebar-start"><slot name="menu-start"></slot></div>
      <div id="sidebar-end"><slot name="menu-end"></slot></div>
    </div>
  </div>
</aside>
```

It is not a native `<dialog>`. Opening the sidebar in sidebar mode:

- `FocusHandler` (a wrapper around `focus-trap`) traps focus inside `<nav>`, so the hamburger
  stays reachable, and restores focus to the hamburger on close.
- `ScrollHandler` locks document scroll (`noscroll` on `<body>`).
- A document `keydown` listener (Escape) and a sidebar `click` listener are attached.

Close triggers: Escape, backdrop click, click on an `<a>` inside the sidebar, hamburger click,
`open = false`, `closeSidebar()`, and leaving sidebar mode (breakpoint change or overflow end).

The hamburger has `aria-expanded`, `aria-controls="sidebar"` and a localised `aria-label` that
switches between `openMenu` and `closeMenu` (`app-navbar.i18n.ts`).

## Styling

All CSS custom properties are documented as `@prop` in `app-navbar.host.scss`. The sidebar
ones are `--app-navbar-sidebar-*`: max width, slide duration, backdrop color and opacity, panel
and item styles. Under `prefers-reduced-motion` the motion tokens cap the sidebar fade at
100ms and the panel no longer slides (it appears in place).

## Out of scope

- Custom hamburger icon or animated icon transitions. The icon swaps between `menu-bars` and
  `close`.
- Sub-components. The layout is slot-based.
