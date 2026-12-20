# 58. Drawer shows a heading and close; menu rows get selected and a pressed fill

Package: `packages/core`

Date: 2026-12-16 · Deck: https://claude.ai/artifact/AXBNXrjLfNYKXm1WiUSkon

## Status

Accepted

Kind: design

## Context

ds-drawer is the touch container of ds-menu, ds-select and ds-datepicker. Select and datepicker build
their own title row beside the drawer's ×, with a 48 px end-margin hack. The menu drawer has no title
and no close button (`closable={false}`). Menu items have no selected state. The pressed menu row
fill is 1.04:1 on white, so a tap shows nothing. Scope is touch only: no hover or focus is designed.

## Decision

ds-drawer gets a `heading` prop that renders a title row (title start, × end) and names the dialog; `label`
stays the accessible name without it. A `label`-only drawer, such as the `ds-hint` drawer that renders its own title, is unchanged. Select
and datepicker drop their own `.drawer-title` and pass `heading`; the menu becomes `closable` and passes its name as `heading`.
ds-menu-item gets `selected` (trailing check, `menuitemradio`). Pressed gets
`surface-selected` (1.54:1 on white).
Rows (touch drawer only: select, phone-input country list, menu) get our standard separator line
(ds-divider look: 2 px, rounded, `border-color-grey-light`) between them, inset 24 px, as a default a tap test confirms (owner UX, 5 people, at least 4 find a
named row on the first tap); text only stays valid if it passes. `--ds-drawer-title-*` tokens stay and are read by ds-drawer; the local `--drawer-title-color` on select
and datepicker is forwarded.

## Considered options

- Show `label` as the title: no new prop, but it would double the title of every `ds-hint` drawer, which renders its own.
- Row look: text only (today), segmented grey boxes, 2 px outlined rows. Boxes and outlines add 8 px per
  row; outlines look like inputs.
- Apple-style sheet (grabber, text "Close", radio circles): new close pattern and a label to translate.

## Consequences

No breaking changes. New mobile and desktop baselines. A drawer with a `label` but no visible title
today would now show one (check consumers in the plan). Revisit when more than two consumers need a
drawer name without a visible title. Open: menu label source, selected state for plain action menus,
width vs pointer type (ADR 0046).
