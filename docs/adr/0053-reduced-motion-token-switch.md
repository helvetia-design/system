# 53. Reduced motion is a token switch

Package: `packages/tokens`, `packages/styles`, `packages/core`, `scripts/figma-sync`

Kind: design

Date: 2026-12-04

## Status

Accepted

## Context

Core had about 110 hand-typed durations, several easings and 15 separate `prefers-reduced-motion`
rules, each with its own idea of what "reduced" means. Some components ignored the setting
(toast, snackbar, app-navbar sidebar, badge pulse, smooth scroll), and JS waited on hardcoded
300ms values that didn't match the CSS. Spec: issue #503.

## Decision

- **DTCG types.** Motion tokens use `$type: "duration"` (`{ "value": n, "unit": "ms" }`) and
  `$type: "cubicBezier"` (`[x1, y1, x2, y2]`). The `transition` composite is not used: it has no
  CSS property field, and components transition several properties with different timings.
  A custom `ds/duration` transform replaces the stock `time/seconds`, so CSS reads `100ms`.
- **Global + Alias only.** Global holds raw values (`Duration.0…600`, `Easing.Decelerate/Accelerate/Standard/Linear`),
  Alias holds intent (`Duration.Instant/Fast/Base/Moderate/Slow/Slower`, `Easing.Enter/Exit/Move/Linear`).
  No Component motion tokens.
- **The reduce switch is a token extension.** Alias durations from `base` up carry
  `$extensions["com.helvetia.reducedMotion"]` referencing Global 100ms. Both CSS formatters
  (base and brand) append a final `@media (prefers-reduced-motion: reduce)` block that re-points
  them; it is last, so it wins. The build throws on an unresolvable reference. Precedent:
  `com.helvetia.responsive`.
- **Never 0ms.** Reduced durations are 100ms, so `transitionend` and the JS waits keep working.
  Movement (translate, scale, size) is removed per component with the `reduced-motion` and
  `fade-fallback` mixins; dropdowns and the accordion open instantly.
- **The switch lives only in CSS.** JS reads the effective value with `getComputedStyle`
  (`motionDurationMs(el, step)` in `@utils`), so a live OS-preference change needs no listener.
  Exceptions read the media query directly (`prefersReducedMotion()`/`scrollBehavior()`): smooth
  scrolling, and the counter, whose slide is gated to `no-preference` in CSS and so has no token
  duration to wait for under reduce.
- **Third-party CSS** (slim-select, noUiSlider, air-datepicker) gets an explicit reduce rule; there
  `0ms` is fine because no JS waits on those transitions.
- **Loops and timing stay literal.** The spinner period and badge pulse are loops outside the
  scale; tooltip delays, toast countdowns and auto-dismiss are timing, not motion.
- **Motion never reaches Figma.** The Figma sync skips `duration`, `cubicBezier` and `transition`
  tokens by type at its single read point (`flattenTokens`).

## Consequences

- Brands get the tokens and the reduce block through the full merge; no brand file changes.
- A consumer override of `--toast-animation-transition`/`--snackbar-animation-transition` with
  literal durations bypasses the 100ms cap (the transform pin still applies).
- The three AppNavbar duration tokens became `duration` aliases and lost their Figma variable ids;
  all three have a baseline entry, so the next sync deletes them; no manual Figma cleanup.
- The token audit reports literal times and easings in `transition*`/`animation*` under a
  `motion` category.
