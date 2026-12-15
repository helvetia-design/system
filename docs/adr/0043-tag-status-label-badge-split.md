# 43. Tag, status label and badge do one job each

Package: `packages/core`, `packages/tokens`, `packages/skills`

Date: 2026-12-04

## Status

Accepted

## Context

`ds-tag` carried alert colors (`success`, `info`, `warning`, `danger`) and a card `position`; `ds-badge`
doubled as a number, a dot and a status marker with a slotted number and a `position`. Three jobs
were spread over two components, and the corner placement was owned by the nested component
instead of its host.

## Decision

- **Tag** answers "what is it?" (category, removable choice, filter toggle, box label).
- **Status label** (`ds-status-label`, new) answers "what state?": one per item, never clickable, not a
  live region.
- **Badge** answers "how many / look here": number (`value`, `max`, `label`), dot or icon. Never
  textual status.
- The badge number is the `value` prop, the default slot is gone. Without `value` and `icon` it is a dot.
- A `ds-badge` in `ds-button` / `ds-tab` sits inline after the label and is tinted with the host text
  color (20%). `color="danger"` keeps the solid badge. Segment items take `badge` + `badgeLabel`.
- `ds-card` owns placement through named slots: `badge` (top-right corner) and `label` (top edge, set by
  `labelPosition`). The first-child positioning is removed.
- Tag count, check and remove button are internal parts of `ds-tag`, not nested badges.
- Truncated tag and status label become focusable and show the full text in `ds-tooltip`.

## Consequences

Breaking change, shipped as a major (core 1.0.0), no deprecation period (only tag `md` stays as a
deprecated alias of `base`). Consumers move tag alert colors to `ds-status-label`, badge text to `value`,
card badges and tags to `slot="badge"` / `slot="label"`. The Baloise migration skill and the Storybook
migration guide cover the mapping.
