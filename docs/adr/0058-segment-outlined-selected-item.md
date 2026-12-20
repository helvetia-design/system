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

## Follow-up 2 (implemented, 2026-12-20) — supersedes follow-up 1

Round 4 with the requester, drawn side by side in a form card next to a secondary and a primary button: the winner is a soft shadow, not a thinner blue edge. Selected item = white pill + `--ds-alias-shadow-box-base` + a 1px grey-2 hairline (`--ds-alias-border-color-grey-light`, `#e8e8e8`). The hairline is decoration and the forced-colors fallback; the selected-state cue becomes the bold `#000d6e` label plus the white fill (Primer precedent: weight + thin edge). This removes the blue edge entirely, so P3 cannot occur. Trade: the edge alone is ~1.1:1 on the track, below the 3:1 of WCAG 1.4.11 — the a11y case rests on the label styling and must be argued as such. Invalid drops its red edge too: the invalid selected item uses the same grey-2 hairline and shadow (`--ds-segment-invalid-item-selected-border-color` → `--ds-alias-border-color-grey-light`); the red track, the red text and the invalid message carry the error, so a second red frame adds nothing. This replaces the 2px `#a01100` error border of the decision above. Disabled keeps its own border colour; the shared width drops to 1px. Unselected item text fades to `#626ba6` (new `--ds-global-color-primary-3-b` via the new alias `--ds-alias-text-color-muted`), so the selected item reads as the active one without a coloured edge. Primary-3 (`#656ea8`, the requester's reference look) was 4.46:1 on the `#f6f6f6` track, just under the 4.5:1 that WCAG 1.4.3 asks for 16px bold text; one step darker gives 4.66:1. Hover and press return to the full action blue. Selected text stays bold `#000d6e`, so the selected-state cue is now weight-neutral colour contrast (15.14:1 vs 4.66:1) plus the white fill. OrangeVacations maps `muted` to its own primary-5 and keeps its look; fading that brand is a separate call. Implementation plan: `docs/plans/components/segment-shadow-impl.md`. Deck (updated): https://claude.ai/artifact/WV7E9RxS1tpdaPBo8rgBKA. Status: chosen by the requester and implemented on PR #643 (`6afdd03b9`, `0b09fa398`, `df0c02825`); it replaces the selected-item and error styling of the decision above when the PR merges.

## Follow-up 1 (proposed, 2026-12-19 — superseded by follow-up 2)

The 2px `#000d6e` edge is token-identical to the secondary button border (`--ds-button-color-secondary-base-border`), and 15.14:1 is five times the 3:1 the rule asks. The team finds it too loud; that harm is reported, not measured, so the proposal stands only if the team confirms it. Proposal: keep the white pill and narrow the edge to the 1px hairline in the same blue (`--ds-segment-item-selected-border-width` → `--ds-alias-border-width-hairline`). One token value, no new token. Invalid and disabled edges share the width and also become 1px. Five options were checked against Carbon, Primer, Material 3 and Apple: wider grey frame (the requester's idea), thin edge, lift with check, neutral grey edge (Primer), solid inverse (Carbon, Apple). A soft blue edge was dropped because it needs a new alias token. Deck: https://claude.ai/artifact/WV7E9RxS1tpdaPBo8rgBKA. Status of this follow-up: Proposed; the Accepted decision above stands until the team picks.
