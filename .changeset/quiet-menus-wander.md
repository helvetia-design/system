---
'@helvetia-design/core': minor
---

**menu**: New `ds-menu` and `ds-menu-item` components open a dropdown menu from any button, link or element (`trigger` prop or `data-menu="<menu id>"`), with nested submenus.
**menu**: Menus support full keyboard navigation, link items, disabled items and dividers, and long menus scroll instead of running off the screen. Closing a menu with Escape or by choosing an item puts focus back on its trigger. Link items that open in a new tab show a link icon. Screen readers announce a menu by its trigger's name, and a submenu by its item, unless `label` is set.
**menu**: On phones and tablets (below 1024 px) menus open as a sheet from the bottom of the screen, like `ds-select`, and a submenu slides in within that sheet with a back button.
**menu**: Menus unfold from their trigger when they open, like `ds-select` and `ds-datepicker`, and only fade when the user prefers reduced motion.
**menu**: Mouse and keyboard share one highlight, like in `ds-select`: pointing at an item highlights it, and the arrow keys continue from there.
**button**: A caret icon (`caret-down`/`caret-up`) on a button that opens a menu or popup now turns while it is open, like in `ds-select`. Screen readers now also announce whether that menu or popup is open.
**popup**: New `--popup-border` custom property, with no border by default. Slotted content can read `--popup-available-height` to fit the space left on screen.
**menu**: `ds-menu` now emits typed `dsWillPresent`/`dsDidPresent`/`dsWillDismiss`/`dsDidDismiss` events. React gets a new `Menu` component that keeps a controlled `open` prop in sync when the menu opens or closes itself; the generated `DsMenu` is deprecated in its favor.
