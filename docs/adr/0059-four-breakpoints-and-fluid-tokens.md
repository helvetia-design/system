# 59. Four breakpoints, fluid type and spacing, use-case containers

Package: `packages/tokens`, `packages/styles`, `packages/core`, `packages/angular`, `packages/skills`

Date: 2026-12-19

## Status

Accepted

## Context

Responsive values switch in steps across three tiers (mobile, tablet, desktop) and six utility prefixes
(`mobile`, `tablet`, `desktop`, `desktop-lg`, `desktop-xl`, `desktop-2xl`, at 769 / 1024 / 1280 / 1440 /
1920 px). Every step is a hard jump: Display 1 goes from 48 to 80 px from one pixel to the next. The
tablet tier starts at 769, so a 768 px wide iPad in portrait gets the mobile layout. Tablet text sizes
equal the desktop ones, and tablet spacing values sit halfway between mobile and desktop.

All container variants share one gutter (16 / 40 / 48 px), and the variant names (`default`, `compact`,
`fluid`) describe a width, not the page they are for.

Adobe Analytics (12 months, 6.3M page views) puts about 52% of page views below 768 px, 2% between 768
and 1024, 20% between 1024 and 1600 and 26% above 1600.

## Decision

- **Four breakpoints**, mobile first, written in `em`: `sm` 0, `md` 768 (48em), `lg` 1024 (64em), `xl`
  1600 (100em). They change the layout (columns, menus, sheets). A new step can be added later as one
  token without renaming the others.
- **Utility prefixes** `@sm:`, `@md:`, `@lg:`, `@xl:` are viewport media queries. Components use
  container queries internally where they need to react to their own width.
- **Fluid type, spacing and container gutters.** Between breakpoints these grow linearly from 360 to
  1440 px viewport width and stay fixed outside that range:
  `clamp(min, intercept + slope · vw, max)`, with the intercept in `rem` so browser zoom and font-size
  settings keep working. Min is the token's `mobile` value, max its `desktop` value.
- **Rounding** to 2 px with `round(nearest, …, 2px)`. `:root` gets the plain `clamp()`; an
  `@supports (width: round(1px, 1px))` block overrides it with the rounded value. A browser without
  `round()` would otherwise drop the whole custom property.
- **A fluid token carries `$extensions["com.helvetia.fluid"]: true`**, a key next to
  `com.helvetia.responsive`, not inside it. Toky edits, the Figma pull and brand overrides rewrite the
  responsive object and would drop a key inside it. The bare `--ds-device-*` variable becomes the clamp;
  the `-mobile` and `-desktop` variables stay fixed values. For fluid tokens the build resolves references
  to literals, because `clamp()` needs numbers.
- **What turns fluid**: text sizes whose mobile and desktop values differ, and spacing from `MD` up.
  Spacing up to `Base` stays fixed so small gaps inside components stay crisp. Component tokens that
  switch by breakpoint today (logo, shape, brand icon tile, modal margin) stay stepped.
- **Containers by use case**:

  | Variant          | Use case                             | Content max | Gutter     |
  | ---------------- | ------------------------------------ | ----------- | ---------- |
  | `page` (default) | Marketing, product and landing pages | 1400 px     | 16 → 96 px |
  | `narrow`         | Calculators, forms, claims flows     | 800 px      | 16 → 48 px |
  | `full`           | Portals, dashboards, back office     | none        | 16 → 32 px |

  The max width applies at every width. App header, navbar and footer use the gutter of their
  container, so they line up with the page. Modals stay 640 px.

- **Figma** keeps the Mobile and Desktop modes; they are the min and max of a fluid token.

## Consequences

The work ships in steps, tracked in #644: the tablet fix (#645), the new names (#647) and their
migration (#648), the fluid build (#649), then containers (#650), typography (#651) and spacing (#652).
These add the new API next to the old one and mark the old one deprecated, so they ship as minor
releases. The next major removes the tablet tier, the old prefixes, mixins and JS keys, and the old
container names (#653).

The old prefixes map to the new ones as follows: `tablet:` → `@md:`, `desktop:` → `@lg:`, and
`desktop-lg:`, `desktop-xl:` and `desktop-2xl:` → `@xl:`. The three large tiers move by 160 to 320 px;
no component in `packages/core` uses them. Until the major, old prefixes stay in `px` and new ones in
`em`, so at a non-default browser font size they switch at slightly different widths.

Type, spacing and container gutters no longer have a tablet value. Visual tests check 360, 768, 1024
and 1440 px.
