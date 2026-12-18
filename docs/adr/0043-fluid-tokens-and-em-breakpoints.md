# 43. Fluid tokens and em breakpoints

Package: `packages/tokens`, `packages/styles`, `packages/core`

Date: 2026-12-04

## Status

Accepted. Slice 1 (breakpoints) shipped here; fluid type/space, container variants and container
queries land in later slices and extend this record.

## Context

Layout breakpoints were 769 / 1024 / 1280 / 1440 / 1920 px, written as `min-width` px in four
places (Base tokens, SCSS mixins, UnoCSS variants, JS helper). Px queries ignore the user's
default font size, and `tablet` started at 769 so a 768 px tablet got the mobile layout.
Plan and decisions D1–D12: `docs/plans/breakpoints-brief.md`, `docs/plans/components/breakpoints-plan.md`.

## Decision

- **Breakpoints:** sm 0 · md 768 · lg 1024 · xl 1440. Px values live only in `Base.tokens.json`
  (Alias `Breakpoint.SM/MD/LG/XL`; DTCG dimensions allow `px|rem`, not `em`).
- **Every consumer converts px to em** (`/ 16`) and uses range syntax `@media (width >= 48em)`:
  token CSS formatter, SCSS `bp()`, UnoCSS variants, JS `matchMedia`. One source, no own lists.
- **Prefixes and mixins:** new `md:` `lg:` `xl:` utilities and `from-/until-md|lg|xl`, `md-only`,
  `lg-only` mixins. `tablet` maps to md (768).
- **Deprecated, removed in next major** (no runtime warning, pure CSS/sassdoc and JSDoc): the
  old prefixes, mixins, JS flags (`mobile tablet touch desktop desktopLg desktopXl desktop2Xl`)
  and token exports. `desktop-lg` (1280) and `desktop-2xl` (1920) keep their values.
- **JS helper** (`packages/core/src/utils/breakpoints`) uses `matchMedia(`(width >= Nem)`)` so it
  agrees with CSS when the font size changes; falls back to `innerWidth` where `matchMedia` is
  missing (jsdom, SSR). New flags `md lg xl` (cumulative, like `min-width`).

## Consequences

- Visual change only at exactly 768 px (tablet layout now applies) and with a non-16 px default font size.
- `em` inside `@container` resolves against the container's font size, not the root (plan risk R4).
- Old API stays until the next major.
