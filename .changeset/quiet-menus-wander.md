---
'@helvetia-design/core': minor
---

**menu**: New `ds-menu` and `ds-menu-item` components. A menu attaches to any element (`trigger` prop or `data-menu="<menu id>"`), follows the WAI-ARIA menu-button pattern with full keyboard navigation (arrows, Home/End, Escape, typeahead, Tab to close), supports items as buttons or links with `start` and `end` content, disabled items that stay focusable, slotted `ds-divider` separators, and nested submenus through an item's `submenu` slot. `ds-popup` gains a `--popup-border` custom property, with no border by default.
