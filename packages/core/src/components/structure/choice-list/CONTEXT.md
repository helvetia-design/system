# Choice list

`ds-choice-list` + `ds-choice-item` (ADR 0059). Rows the user picks from.

## Contract

- A `ds-choice-group` holds rows under a heading (one level only). The list writes `groupSelection` and `inverted` onto groups and `groupDisabled` / `groupEdge` onto rows; a group tells the list when its slot or `disabled` changes with the internal `dsChoiceGroupSync` event. Roles: `group` + `aria-label` for `single` / `multiple`, `listitem` holding a named nested `list` for `none`.
- The list owns state. It writes `groupSelection`, `groupIndicator`, `selected`, `focusable` and `inverted` onto each child item (the `checkbox-group` pattern); the item renders `role`, `aria-selected`, `aria-disabled` and `tabindex` on its own host from those props, so SSR output carries the roles.
- `selection="none"`: `role="list"` / `listitem`; each row is an `<a>` (with `href`) or a `<button>`. Every row is a tab stop. A disabled row is not focusable: a disabled `<button>` is `disabled`, a disabled link has no `href` and keeps `aria-disabled`.
- `single` / `multiple`: `role="listbox"` / `option`, roving tabindex, Arrows (wrapping at the ends)/Home/End move focus, letters jump to the next match, Space/Enter select. `single` never deselects.
- `value` is mutable: the list sets it on a user selection, then emits `dsChange` with the bare value. A consumer-set `value` never emits. `multiple` accepts an array or a comma-separated string; the emitted array follows DOM order.
- Marker (`indicator`), by selection:

  | selection  | `check`              | `control`                 | `none`                              |
  | ---------- | -------------------- | ------------------------- | ----------------------------------- |
  | `none`     | no marker            | no marker                 | no marker (the prop is ignored)     |
  | `single`   | check, end (default) | radio, start              | not allowed: warns, default applies |
  | `multiple` | check, end           | checkbox, start (default) | not allowed: warns, default applies |

- 2.4.11 (focus not obscured): the list sets no scroll margin. A consumer with a sticky header inside the scroll area owns it; check by hand.
- State styling reads `[aria-selected='true']` / `[aria-disabled='true']` on the host (documented exception to the no-attribute-selector rule).

- The option name comes from its content (label and description; `start` / `end` text too), not from an `aria-label`: axe `label-content-name-mismatch` (WCAG 2.5.3) fails when visible text is missing from the name.

## Styles

- `choice-list.mixin.scss` holds the row look (`vars`, `layout`, `style`, `states`) for both modes.
- `item/choice-item.host.scss` adds markers, selected, option focus, inverted and forced colors.
- `choice-list.style.scss` is the CSS-only class `.ds-choice-list` for `selection="none"` rows only; a listbox needs the component for its keyboard behavior.
- Tokens: `Choice.Item.*` in `Base.tokens.json`, each resolving to the same Alias/Device token as its `List.Item.*` twin.

## Not in release 1

Collapsible groups, sticky headings, type-ahead, form association, a `menu` role mode, menu/select adoption, Figma.
