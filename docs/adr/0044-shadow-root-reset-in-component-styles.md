# 44. Shadow-root reset ships inside each component's styles

Package: `packages/core`

Date: 2026-12-04

## Status

Accepted. Amends [ADR 0031](0031-ssr-hydrate-build.md) (global style in declarative shadow roots), [ADR 0033](0033-not-defined-hydration-visibility.md) (where the `:not(:defined)` gate applies) and the CSP note of [ADR 0042](0042-scoped-ssr-for-non-react-consumers.md).

## Context

With `extras.addGlobalStyleToComponents: true` Stencil prepends the whole `globalStyle` to every declarative shadow root (about 2.5 KB, a second `<style>` per root, no CSP nonce without a runtime patch, #477). The client never adds the global sheet to a root that already exists, so `'client'` would drop the reset for every server-rendered root (#326). Most of the 2.5 KB is the `:not(:defined)` gate, which never matches inside a shadow root: server hosts carry `class="hydrated"`.

## Decision

- The reset (minireset + `:host` box-sizing) lives in `src/reset.scss`. Every `shadow: true` component `@use`s it first in its style file; `ds-card-actions` got a style file for it.
- `extras.addGlobalStyleToComponents` is `false`.
- The `hydrate-global-style-nonce` rollup patch is removed. The reset carries the nonce with the component style, through Stencil's own path.
- `global/global.scss` stays the document stylesheet (reset + gate).
- `config/shadow-reset.spec.ts` fails when a shadow component's style file does not use the reset first.

## Considered options

- **Shrink the global style to the reset.** Leaves two `<style>` per root and keeps the Stencil patch.
- **`<link rel="stylesheet">` per root.** Needs a hosted URL the hydrate build cannot know, a `style-src` entry, and has an unverified flash risk before hydration.
- **`addGlobalStyleToComponents: 'client'`.** Loses the reset permanently for server-rendered roots.
- **Post-process the HTML.** Only a consumer-side step; HTML has no way to share a sheet between roots.

## Consequences

- One `<style>` per styled shadow root instead of two; about 2 KB less per root. Demo page (`?repeat=10`): DSD raw 23 MB to 20.1 MB, gzip 2.16 to 2.0 MB, `<style>` 2900 to 1450; scoped 2.8 to 2.5 MB raw, 297 to 290 KB gzip.
- Gzip barely moves: component styles still repeat per root, and declarative shadow DOM has no cross-browser way to share a sheet.
- Scoped components get the reset too. Each component style grows by about 0.5 KB raw on the client.
- Checked locally in Firefox and WebKit (one `<style sty-id>`, reset before and after hydration, with and without a nonce `style-src`); no new CI project.
