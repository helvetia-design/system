# 58. Segment shows the selected item as an outlined pill

Package: `packages/core`

Date: 2026-12-18 · Deck: https://claude.ai/artifact/72XHJ6uMQ45eTG3ba5fJS4

Kind: design

## Status

Accepted

## Context

`ds-segment` marks the selected item with a pale fill (`#cccfe2` on `#f6f6f6`, 1.42:1; WCAG 1.4.11 asks 3:1) and the same text colour as unselected items. Each item also reserves 38px per side for a check mark that is only visible in the vertical layout, so items are wider than needed. Evidence and library comparison: `docs/plans/components/segment-research.md`.

## Decision

Selected item = white pill with a 2px `#000d6e` border on the existing `#f6f6f6` track (15.14:1). No dividers. Drop the reserved check space in the horizontal layout. Error uses a 2px `#a01100` border on the `#fce8e6` track (6.92:1). Motion stays 200ms. The outline keeps the primary button the loudest element (DNA D15).

## Considered options

- Checked lift (white pill, shadow, visible check): passes contrast, but keeps the wide items and adds a glyph.
- Solid inverse (Carbon): passes contrast, but a filled blue item competes with the primary action and breaks D15.

## Consequences

- Breaking: visual only. All segment baselines change. Selected background becomes white, new selected-border tokens, invalid tokens restyled, divider tokens unused (deprecate). No prop, DOM or ARIA change.
- Risks: reads like an outlined button; focus ring needs a gap from the border (1.64:1 against it); no surveyed library uses an outline.
- Revisit when more than two consumers override the selected border or fill (GitHub code search for the override variable).
