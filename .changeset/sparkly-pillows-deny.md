---
'@helvetia-design/core': major
---

New `ds-status-label` for states; `ds-tag` and `ds-badge` are reworked, one pill and one job each.

- Tag: the `success`, `info`, `warning` and `danger` colors moved to `ds-status-label`. New `white` color, `icon`, `count` and `selectable`. `md` is now `base`, `closable` works on `base` only, and `lg` is display-only. The `position` prop is removed.
- Badge: the number goes in `value` (no more default slot), with new `label` and `max`, new colors and an `xs` size. The `position` prop is removed. A dot (no value or icon) is meant for `danger`, `primary`, `info` and `success`; other colors log a warning.
- Card: new `badge` and `label` slots, placed with `labelPosition`.
- Button, tabs and segment: a badge sits inline after the label. Segment items get `badge` and `badgeLabel`.
- Close: new `action` (`close` or `remove`) and `subject`; corners now match the button (no circle).
- Removed tag tokens: `--ds-tag-radius`, `--ds-tag-default-*`, `--ds-tag-close-gap`, and the `md` and old color tokens.
- See the migration guide "Tag, Status label and Badge".
