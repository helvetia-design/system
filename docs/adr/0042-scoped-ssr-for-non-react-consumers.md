# 42. Scoped SSR for plain-HTML and CMS consumers

Package: `packages/core`, `packages/playwright`, `apps/integration-ssr`

Date: 2026-12-03

## Status

Accepted. Amends [ADR 0031](0031-ssr-hydrate-build.md) (DSD is no longer the only server render mode) and the filter rule of [ADR 0039](0039-ssr-tests-compare-against-visual-baselines.md) (`--update-snapshots` must exclude both SSR projects). The CSP and size notes are amended by [ADR 0044](0044-shadow-root-reset-in-component-styles.md).

Narrowed by [ADR 0043](0043-framework-apps-use-shadow-dom.md): scoped SSR is for CMS and plain-HTML pages only; framework apps use shadow DOM.

## Context

ADR 0031 serializes shadow roots as declarative shadow DOM (DSD) for the React wrappers. DSD repeats each component's `<style>` inside every shadow root. For plain-HTML and CMS pages with many components the markup gets large. Measured on the web-component demo page (`apps/integration-ssr`, `?repeat=10`, 1245 `ds-*` elements, 4x CPU throttle, Slow 4G 1.6 megabit per second / 150 ms, cache disabled, Chromium via CDP; median of 5 runs, range in brackets; 2026-12-04, scoped = mixed config of `@helvetia-design/core/ssr`, icons reserve their size, #498 fixes; MacBook at load 3-8). "Ready" = every `ds-*` upgraded (the demo badge). Script: `measure.mjs` in the session scratchpad, not committed.

|                    | DSD                | Scoped (mixed)   | CSR              |
| ------------------ | ------------------ | ---------------- | ---------------- |
| HTML gzip          | 2.0 MB             | 290 KB           | 4 KB             |
| HTML raw           | 20.1 MB            | 2.5 MB           | 98 KB            |
| `<style>` elements | 1450               | 204              | -                |
| FCP = LCP          | 1.24 s (1.0-1.3)   | 1.05 s (1.0-1.1) | 0.84 s (0.8-0.9) |
| All `ds-*` ready   | 16.3 s (15.5-16.8) | 5.8 s (5.7-6.1)  | 4.1 s (3.9-4.3)  |
| CLS                | 0.001              | 0.001            | 2.5 (2.0-3.2)    |

Sizes re-measured after [ADR 0044](0044-shadow-root-reset-in-component-styles.md) moved the reset into the component styles (before: DSD 2.16 MB gzip / 23 MB raw / 2900 styles, scoped 297 KB / 2.8 MB / 365); the timing rows are from before that change and were not re-measured. The 1450 DSD styles are one per styled shadow root (50 `ds-heading` roots inside `ds-card-title` render empty, as before).

The CSS-class page (`/demo/css/*`) gives the same CLS for DSD and scoped (0.001), 0.109 for CSR; HTML gzip 201 KB (DSD), 198 KB (scoped). Server render time was not re-measured (earlier: 230-410 ms DSD, 210-230 ms scoped). Chromium does not throttle `localhost`; the run uses the LAN address. Earlier figures (CLS scoped 0.07-0.14, finished page ~4 s / ~2 s, gzip 2.27 MB / 147 KB) predate the mixed config and likely came from a network that was not throttled.

Stencil's `serializeShadowRoot: 'scoped'` (with `fullDocument: true`) renders components as scoped light DOM with the component styles hoisted once into `<head>`. The client converts it to real shadow DOM on hydration (observed: 125 of 129 components).

## Decision

- Plain-HTML and CMS consumers render with `serializeShadowRoot: 'scoped'` and `fullDocument: true`. `fullDocument: false` does not hoist the styles.
- React and Next stay on DSD (`stencil.bindings.react.ts`, `components.server.ts` unchanged).
- Playwright gets a second project `🧬 SSR / Scoped` with the same `testMatch` and `snapshotPathTemplate` as `🧬 SSR`, so it compares against the same baselines. `renderSsr` reads `serializeShadowRoot` from the project `metadata` (default DSD). Tests read the mode with `ssrMode()` and mark per-mode failures with `test.fixme`, citing an issue.
- No scoped baselines. `--update-snapshots` never runs on either SSR project without a `-g` filter on `-ssr-static` tests.

## Mixed mode

Amended after the first scoped rollout: Stencil takes per-tag modes (`serializeShadowRoot: { default: 'scoped', 'declarative-shadow-dom': [...] }`). Plain-HTML and CMS pages use that: scoped by default, and a fixed list of families always as DSD: app-navbar, app-footer, carousel, datepicker, slider, tabs, steps, segment, pagination, modal, drawer, sheet, popup, toast, snackbar, notification, alert-container, select, phone-input, file-upload, number-input, counter (with their child tags; families move together). They appear a few times per page, so DSD costs little size, and their internals (slotted layout, popups, inner controls) are where the scoped cascade differed from the shadow one. The list is exported as `ssrSerializeShadowRoot` from `@helvetia-design/core/ssr`. `ssrRenderOptions` from the same module adds `fullDocument: true` and `maxHydrateCount: Number.MAX_SAFE_INTEGER` (Stencil stops after 300 components by default and leaves the rest as bare unstyled tags), so a CMS spreads it into `renderToString`. A scoped component nested in a listed one gets its style copied into that shadow root by Stencil, so no list expansion was needed. `🧬 SSR / Scoped` runs this mixed config.

## Considered options

- **DSD for everyone.** One mode, but 15x the gzip size and twice the time to a finished page on large pages. Rejected for non-React consumers.
- **CSR only.** Smallest transfer, but blank page and CLS 2.5-3.2. Rejected.
- **A `mode` option on `setupSsrVisualTest`/`mountSsr`.** Would touch every SSR test file. Rejected for project metadata.

## Consequences

- Scoped trades markup size for hydration time: CLS now matches DSD (0.001, was 0.07-0.14 before the mixed config and icon size reservation). Server-markup screenshots may still exceed the 0.02 threshold, so some components get a scoped `test.fixme` until fixed.
- SSR CI time doubles (about 1.6-2 s per screenshot test, ADR 0039).
- CSP: scoped output emits no global-style `<style>`; component styles carry the nonce from `<meta name="csp-nonce">`. The DSD reset travels in the component style and gets the nonce the same way (#477, [ADR 0044](0044-shadow-root-reset-in-component-styles.md)).
- `ssrMode()` uses `test.info()` and throws outside a test body.
- **Dev server:** the dev client hydrates scoped markup only with HMR off. HMR makes Stencil append each component `<style>` into the shadow root before hydration, and the client adopts scoped markup only into an empty shadow root. `stencil.config.ts` sets `devServer.reloadStrategy: 'pageReload'` under `DS_SSR_TESTING` (the `🧬 SSR` webServer), so `🧬 SSR / Scoped` runs against the dev server. Consumers ship production builds and are unaffected.
