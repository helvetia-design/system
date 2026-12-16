# Choice list

`ds-choice-list` + `ds-choice-item` (ADR 0059). Rows the user picks from.

## Contract

- The list owns state. It writes `groupSelection`, `groupIndicator`, `selected`, `focusable`, `inverted` and `size` onto each child item (the `checkbox-group` pattern); the item renders `role`, `aria-selected`, `aria-label`, `aria-description`, `aria-disabled` and `tabindex` on its own host from those props, so SSR output carries the roles.
- `selection="none"`: `role="list"` / `listitem`; each row is an `<a>` (with `href`) or a `<button>`. Every row is a tab stop. A disabled row keeps `aria-disabled` and stays focusable (a disabled link gets `tabindex="0"`).
- `single` / `multiple`: `role="listbox"` / `option`, roving tabindex, Arrows/Home/End move focus, Space/Enter select, no wrap. `single` never deselects.
- `value` is mutable: the list sets it on a user selection, then emits `dsChange` with the bare value. A consumer-set `value` never emits. `multiple` accepts an array or a comma-separated string; the emitted array follows DOM order.
- Marker: `check` at the end (default for `single`), checkbox at the start (default for `multiple`), `control` = radio for `single`. `indicator="none"` is only valid with `selection="none"`.
- State styling reads `[aria-selected='true']` / `[aria-disabled='true']` on the host (documented exception to the no-attribute-selector rule).

## Styles

- `choice-list.mixin.scss` holds the row look (`vars`, `layout`, `style`, `states`) for both modes.
- `item/choice-item.host.scss` adds markers, selected, option focus, inverted, size and forced colors.
- `choice-list.style.scss` is the CSS-only class `.ds-choice-list` for `selection="none"` rows only; a listbox needs the component for its keyboard behavior.
- Tokens: `Choice.Item.*` in `Base.tokens.json`, each resolving to the same Alias/Device token as its `List.Item.*` twin.

## Not in release 1

Groups and headings, type-ahead, form association, a `menu` role mode, menu/select adoption, Figma.
