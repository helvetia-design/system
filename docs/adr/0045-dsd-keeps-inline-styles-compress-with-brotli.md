# 45. Declarative shadow DOM keeps one inline `<style>` per root; serve SSR HTML with brotli

Package: `packages/core`

Date: 2026-12-04

## Status

Accepted. Follows [ADR 0044](0044-shadow-root-reset-in-component-styles.md) (one `<style>` per root) and [ADR 0043](0043-framework-apps-use-shadow-dom.md) (framework apps use shadow DOM); complements the CMS mode of [ADR 0042](0042-scoped-ssr-for-non-react-consumers.md). Closes the question of [#499](https://github.com/helvetia-design/system/issues/499); related: [#478](https://github.com/helvetia-design/system/issues/478), [#502](https://github.com/helvetia-design/system/issues/502) (CSS size audit).

## Context

Declarative shadow DOM (DSD) repeats each component's `<style>` inside every shadow root, so HTML grows with the number of instances. [#499](https://github.com/helvetia-design/system/issues/499) asked whether the repetition can go. The plan (`docs/plans/components/ssr-dsd-component-styles-plan.md`) listed five options: (1) a `<link rel="stylesheet">` per root, (2) shared or declarative adopted stylesheets, (3) accept it for DSD, (4) a Stencil-level change, (5) shrink the component CSS. A spike built option 1 on the demo server (`apps/integration-ssr`, since removed) and measured all three modes.

HTML bytes, `/demo/wc/*`, raw / gzip-6 / brotli-5 / brotli-11:

| `repeat` | Mode                   | Raw        | gzip-6    | brotli-5 | brotli-11 |
| -------- | ---------------------- | ---------- | --------- | -------- | --------- |
| 1        | DSD, inline `<style>`  | 2,312,465  | 235,858   | 45,627   | 38,177    |
| 1        | DSD, `<link>` per root | 113,992    | 17,188    | 14,251   | 12,337    |
| 1        | scoped (mixed)         | 648,579    | 77,480    | 58,162   | 46,987    |
| 10       | DSD, inline `<style>`  | 21,835,520 | 2,179,849 | 77,195   | 60,253    |
| 10       | DSD, `<link>` per root | 887,120    | 92,881    | 39,747   | 28,072    |
| 10       | scoped (mixed)         | 2,623,878  | 298,070   | 85,433   | 66,684    |

The `<link>` variant also needs 26 CSS files (366,643 bytes raw, about 51 KB gzip, about 42 KB brotli), cacheable.

Why gzip fails and brotli does not: component styles are 20 to 60 KB each, and gzip's 32 KB window cannot see the previous copy. Brotli's large window dedupes them. With brotli, DSD is smaller than mixed scoped.

`<link>` per root, tested in all three engines:

- Chromium blocks parsing on each link: no flash of unstyled content (FOUC).
- Firefox and WebKit with a cold cache show FOUC (default-styled buttons, page height 2,901 px growing to about 11,000 px), also with JavaScript enabled. A warm cache is fine everywhere.
- Nothing inside a shadow root mitigates it, and React wrappers cannot add to `<head>`.
- Hydration is clean (the client replaces the links with adopted sheets) and a CSP is fine.

Shared or declarative adopted stylesheets (`<link import>`, `@sheet`) have no shipping browser.

## Decision

- Keep one inline `<style>` per shadow root. No `<link>` per root, no Stencil patch.
- Consumers serving SSR HTML use brotli (or zstd) on the response. gzip is not enough for DSD.
- File an upstream Stencil feature request for sharing styles across roots (a per-root style serialization hook or declarative shared sheets).
- Revisit when declarative shared stylesheets ship in the three engines or the upstream request lands.

## Considered options

- **`<link rel="stylesheet">` per root.** Raw size drops about 20-fold and brotli about 1.5-fold, but Firefox and WebKit flash unstyled content on a cold cache, it needs a hosted CSS URL the hydrate build cannot know, and every app needs a new setup step.
- **Shared or declarative adopted stylesheets.** No browser ships it. React wrappers render each component in its own document, so sharing would be partial anyway.
- **Patch Stencil.** Without a browser sharing mechanism a patch can only emit links (above). Rejected; request it upstream instead.
- **Shrink the component CSS** (plan option 5). Cuts a constant factor, does not change scaling. Tracked separately in [#502](https://github.com/helvetia-design/system/issues/502).
- **Scoped SSR for everything.** Smaller raw and gzip, but [ADR 0043](0043-framework-apps-use-shadow-dom.md) keeps framework apps on shadow DOM. Plain-HTML and CMS pages already use it ([ADR 0042](0042-scoped-ssr-for-non-react-consumers.md), [#478](https://github.com/helvetia-design/system/issues/478)).

## Consequences

- DSD HTML stays large uncompressed (2.3 MB raw at `repeat=1`, 21.8 MB at `repeat=10`) and the browser still parses every byte; only the transfer shrinks.
- Without brotli or zstd on the response, a DSD page ships about 2 MB of gzip at `repeat=10`. The getting-started guide and `packages/core/CONTEXT.md` say so.
- No new build step, asset or CSP entry. Behavior before and after hydration is unchanged.
- The decision is reversible: it depends only on browser and Stencil support, listed above.
