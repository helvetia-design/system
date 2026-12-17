# Brief — Breakpoints, fluid tokens, container

Source: deck "Breakpoints" https://claude.ai/artifact/8W11h5215Yo18UrSwxUt2o (slides 11–26). Grilled 2026-12-04.

## Goal

Replace the stepped mobile/tablet/desktop token tiers with fluid type and spacing, move layout
breakpoints to 0 · 768 · 1024 · 1440 (em), let layout components respond to their own width
(container queries), and give the container one variant per use case. Additive first (minor),
removal in the next major.

## Scope

- **Detailed:** Phase 1 (foundations) and Phase 2 (components).
- **Outline only:** Phase 3 (removal in next major).
- Out: screen-height units (dvh/svh) — explicitly excluded.

## Decisions (fixed)

1. **Fluid range:** linear from 360 to 1440 viewport. Min = today's mobile value, max = today's desktop value.
2. **Tokens store min + max** (not clamp strings), plus one shared range. Build generates
   `clamp(min-rem, intercept-rem + slope-vw, max-rem)`; spacing wrapped in `round(…, 4px)`,
   type rounded to whole px. Figma: two modes (min = 360, max = 1440).
3. **Fixed (not fluid):** text ≤ 18 px, spacing ≤ 16 px (none … base), all Alias gaps/paddings, control sizes, touch targets.
4. **Fluid type:** display 1 48→80, display 2 32→48, h1 28→40, h2 24→32, h3 20→24.
   **Fluid space:** md 20→24, lg 24→32, xl 32→48, 2xl 48→64, 3xl 56→96, 4xl 64→128.
5. **Line height:** text 1.5 · headings 1.3 · display headings 1.1.
6. **Breakpoints:** sm 0 · md 768 (48em) · lg 1024 (64em) · xl 1440 (90em). Written as range
   syntax `@media (width >= 48em)`. 1280 and 1920 steps dropped.
7. **Prefixes:** add `md:` / `lg:` (carousel items-per-view, grid/col classes, any other API);
   `tablet:` / `desktop:` keep working, deprecated; `tablet:` maps to md (768). Removal next major.
8. **Mixins:** new size-named mixins; old ones (mobile, tablet, desktop, desktop-lg/xl/2xl,
   high-definition, widescreen, fullhd, touch…) stay, deprecated.
9. **Container queries:** card, carousel, grid, form layout switch on their own width.
   Navbar, hint, snackbar, pagination stay on viewport (JS breakpoint helper).
10. **JS breakpoint helper** (`packages/core/src/utils/breakpoints`) reads values from token output, no own list.
11. **Container:** `page` content max 1400, gutter 16→96 · `narrow` content max 800, gutter 16→48 ·
    `full` no max, gutter 16→32 · modal stays 640. Names replace default/compact/fluid (old names
    deprecated aliases). App header/footer use the same gutter as their container.
12. **Visual tests** at 360, 768, 1024, 1440 + a 200 % zoom check.

## Constraints

- Phases 1–2 must be non-breaking (minor + changesets). Deprecation per `docs/ARCHITECTURE.md`.
- WCAG 2.2 AA: 1.4.4 resize text (rem + vw, max ≤ 2.5 × min), 1.4.10 reflow at 320 px.
- Brand files (OrangeVacations) must follow.

## Open for the planner

- Exact token JSON shape for min/max (DTCG-compatible), and how Style Dictionary emits it.
- Where em breakpoints live so SCSS, CSS and JS share one source.
- Which components use `tablet:`/`desktop:` prefixes today (full list).
- Migration order and release slicing (how many minors).
- Component tokens that switch per breakpoint today (shape, brand icon tile, logo, modal margin, popup padding): stay stepped at md/lg or go fluid.

## Gate decisions

Plan approved 2026-12-04 (`docs/plans/components/breakpoints-plan.md`), all recommendations:

1. `Text.Size.MD` fluid 16→18 — the one exception to "text ≤ 18 px fixed".
2. Ownership: token-engineer → `packages/tokens/src`, `scripts/figma-sync`; component-engineer → `packages/styles/src`, `packages/core/src/utils`.
3. `md:` = container width in grid/form/carousel, viewport width in utility classes. Accepted.
4. Add `xl:` prefix replacing `widescreen:`/`desktop-xl:`.
5. Shape, logo, brand icon tile, modal margin, popup padding stay stepped at md/lg.
6. Figma moves to two modes only in the next major.
7. (S2, 2026-12-04) Component tokens that reference a fluid Device token go fluid (same endpoints as their old steps). Exception: the decision-5 list stays stepped — `Popup.Padding` gets its own stepped value matching `Popup.Closable.PaddingEnd`.
8. (S3, 2026-12-04, orchestrator — confirm in PR) The 2.5× max/min rule (WCAG 1.4.4) applies to fluid **text** tokens only; container gutters 16→64 / 16→48 are space, not text.
9. (S4, 2026-12-04) Checkbox/radio (+ groups) get `colsMd` / `colsLg`; `colsTablet` deprecated, maps to `colsMd`.
10. (S4, 2026-12-04) Overrides decision 3: `md:`/`lg:`/`xl:` = viewport (utility classes, any viewport API); `@md:`/`@lg:`/`@xl:` = container width (grid `.ds-col`, form `.ds-form-col`, carousel `items-per-view`). Tailwind v4 convention; fixes "same prefix, two meanings". Unreleased, so plain rename.
11. (2026-12-16) Overrides decision on xl: `xl` moves 1440 → 1600 (100em). Adobe Analytics (12 months, 6.3M PVs) shows 1200–1599 is one content cluster with the best conversion; 1600–1899 is a traffic gap, so the edge goes there. FluidMin/FluidMax stay 360/1440, Figma frames stay 360/1440, container `page` max stays 1400. Deprecated `desktop-xl`/`widescreen`/`desktopXl` keep their old 1440 edge. Unreleased, so plain value change.
12. (2026-12-17) Page container gutter max 64 → 96 (fluid 16→96 over the 360–1440 ramp, step 4px). Narrow and full gutters unchanged. Unreleased, so plain value change.
