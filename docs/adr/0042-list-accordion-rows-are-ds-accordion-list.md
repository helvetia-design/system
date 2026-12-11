# 42. List accordion rows are ds-accordion-list

Package: `packages/core`, `packages/tokens`, `packages/skills`

Kind: design

Date: 2026-11-26

## Status

Accepted

## Context

`ds-item` could switch into an accordion with `variant="accordion"`. That gave it a second, partial
accordion API (`accordion*` props, `dsAccordion*` events, an `accordion-content` slot and part, a
list-specific token) that duplicated `ds-accordion`. Group relationships, heading levels and
one-open-at-a-time are already solved by `ds-accordion`, while the list row look (border, padding,
hover/active backgrounds, `lg`, inverted) only existed on the `ds-item` side.

## Decision

- A separate component, `ds-accordion-list`, renders the list row look. `ds-accordion` gets no `list` prop. The
  two have different intent and usage: `ds-accordion-list` is a row of a `ds-list`, `ds-accordion` is a standalone
  section that can be a button or a title. A boolean on one tag would need "incompatible with" rules between
  props; two tags need none, and `ds-accordion-list` simply has no `button*` or title props.
- `ds-accordion` also gets an `inverted` boolean (see ADR 0038), and `ds-accordion-list` has its own `inverted`.
- Behavior is shared, not inherited. Both components use `accordion/accordion.utils.tsx` (ids, group closing,
  toggle events, marker, nested-interactive click check) and `accordion/accordion.mixin.scss`; the inverted values
  live once in `accordion/_inverted.scss`. Props, slots, parts and events are the same, and a `group` name works
  across both tags.
- Rows are used standalone: stacked `ds-accordion-list` siblings, no `ds-list > li` needed. A nested row goes
  directly into the parent's `content` slot (`<ds-accordion-list slot="content">`) and is indented on the left only
  by `--ds-accordion-list-nested-indent`, with no nesting prop and no vertical padding: the row border lines are
  absolutely positioned at the bottom of the summary and of the open content, so nested rows overlap the parent
  line and render once. Plain content of a row is not indented.
- `ds-list > li > ds-accordion-list` still works and stays the way to get list semantics and the
  `size="lg"` and inverted cascade for a whole list. The row has its own `size` prop (`lg`, like `ds-list`) so a
  standalone row can be large; an explicit `size` on the row wins over the inherited `ds-list` size, and nested rows
  inherit the size of their parent row through the same custom-property cascade. The old shape
  `<section slot="content"><ds-list>…</ds-list></section>` is still indented.
- All list-look values are `accordion-list-*` component tokens consumed only by `ds-accordion-list`, so a
  `ds-accordion` slotted in a list is unaffected. Defaults go through `vars.local`, and
  the size mods (`--mod-accordion-list-size-min-height`, `--mod-accordion-list-size-padding-y`) are set on the row only by its own `size="lg"` (`.is-lg`); without a `size` they are never set on the row, so the inherited `ds-list.is-lg` values are not shadowed. `.is-inverted` does set the color mods (`--mod-accordion-list-color-border-*`, `--mod-accordion-list-color-background-*`) on the row: it is the inverted state, and `ds-list.is-inverted` sets the identical values, so the two cascades agree.
- `ds-list.is-lg` and `ds-list.is-inverted` set `--mod-accordion-*` on the list, the same cascade it
  already uses for `ds-item`. This is an intentional cascade, not token borrowing. Both include one shared SCSS mixin (`accordion/_inverted.scss`), so the inverted values are defined once, and
  both set an inherited `color` (the inverted summary token) so slotted content is readable on the dark surface.
- All accordion API is removed from `ds-item` and `ds-list`, including the CSS-only `li details` block and
  `List.Item.Accordion.PaddingY`. No deprecation shim, by human decision.

## Consequences

- The accordion API on `ds-item`/`ds-list` is removed outright: consumers must migrate to `ds-accordion-list`. By explicit human decision every release note for this change is a `minor`, and there is no deprecation step or shim.
- CSS-only users lose the list-style `details` accordion until a follow-up adds it to the accordion styles.
- The Figma variable for the removed token is retired by the CI token sync.
- The Baloise migration skill rewrites `bal-list-item-accordion-*` into stacked `ds-accordion-list` rows.
- Standalone rows avoid the HTML `li` start-tag problem: nested rows are plain custom elements, so no wrapper is needed. Only the optional wrapped shape still needs a `<section slot="content">` around a nested `ds-list` (never `slot="content"` on the `ds-list` itself), because the `li` rule treats custom elements, `div`, `p` and `address` as transparent and would let the first nested `<li>` close the outer `<li>`.
- A standalone row is base size unless it sets `size="lg"`; without `size` it follows an enclosing `ds-list`.
- Nested rows (and a wrapped nested `ds-list`) must not get extra vertical padding, or its border lines no longer overlap.
