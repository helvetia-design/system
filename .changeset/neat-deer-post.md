---
'@helvetia-design/core': minor
---

**drawer**: New `heading` prop shows a title row next to the close button and names the dialog.
**menu**: Touch menus show their name as a title with a close button, and rows get a separator line and a visible pressed state.
**menu**: New `selected` prop on `ds-menu-item` marks the chosen item with a check icon.
**core**: Select and datepicker drawers now take their title from the drawer's `heading`; the `--drawer-title-*` overrides keep working.
**choice-list**: New `ds-choice-group` puts a heading above a run of rows; `disabled` on a group disables its rows.
**choice-list**: New `collapsible` prop turns group headings into buttons that fold their rows; `ds-choice-group` gets `open` and a `dsToggle` event.
