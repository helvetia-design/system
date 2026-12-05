# 42. Scoped SSR for plain-HTML and CMS consumers

Package: `packages/core`, `packages/playwright`, `apps/integration-ssr`

Date: 2026-12-03

## Status

Accepted. Amends [ADR 0031](0031-ssr-hydrate-build.md) (DSD is no longer the only server render mode) and the filter rule of [ADR 0039](0039-ssr-tests-compare-against-visual-baselines.md) (`--update-snapshots` must exclude both SSR projects).

## Context

ADR 0031 serializes shadow roots as declarative shadow DOM (DSD) for the React wrappers. DSD repeats each component's `<style>` inside every shadow root. For plain-HTML and CMS pages with many components the markup gets large. Measured on the web-component demo page (`apps/integration-ssr`, `?repeat=10`, 1245 `ds-*` elements, 4x CPU throttle, slow 4G, noisy machine):

|                       | DSD        | Scoped     | CSR                                     |
| --------------------- | ---------- | ---------- | --------------------------------------- |
| HTML gzip             | 2.27 MB    | 147 KB     | 4 KB                                    |
| HTML raw              | 24 MB      | 1.2 MB     | -                                       |
| `<style>` elements    | 2900       | 27         | -                                       |
| Server render         | 230-410 ms | 210-230 ms | -                                       |
| Finished page visible | ~4 s       | ~2 s       | blank until ~4 s (unstyled text at 1 s) |
| CLS                   | 0.001      | 0.07-0.14  | 2.5-3.2                                 |

Stencil's `serializeShadowRoot: 'scoped'` (with `fullDocument: true`) renders components as scoped light DOM with the component styles hoisted once into `<head>`. The client converts it to real shadow DOM on hydration (observed: 125 of 129 components).

## Decision

- Plain-HTML and CMS consumers render with `serializeShadowRoot: 'scoped'` and `fullDocument: true`. `fullDocument: false` does not hoist the styles.
- React and Next stay on DSD (`stencil.bindings.react.ts`, `components.server.ts` unchanged).
- Playwright gets a second project `🧬 SSR / Scoped` with the same `testMatch` and `snapshotPathTemplate` as `🧬 SSR`, so it compares against the same baselines. `renderSsr` reads `serializeShadowRoot` from the project `metadata` (default DSD). Tests read the mode with `ssrMode()` and mark per-mode failures with `test.fixme`, citing an issue.
- No scoped baselines. `--update-snapshots` never runs on either SSR project without a `-g` filter on `-ssr-static` tests.

## Considered options

- **DSD for everyone.** One mode, but 15x the gzip size and twice the time to a finished page on large pages. Rejected for non-React consumers.
- **CSR only.** Smallest transfer, but blank page and CLS 2.5-3.2. Rejected.
- **A `mode` option on `setupSsrVisualTest`/`mountSsr`.** Would touch every SSR test file. Rejected for project metadata.

## Consequences

- Scoped trades layout stability for size: CLS 0.07-0.14 against 0.001. Server-markup screenshots may exceed the 0.02 threshold, so some components get a scoped `test.fixme` until fixed.
- SSR CI time doubles (about 1.6-2 s per screenshot test, ADR 0039).
- The CSP `nonce` limitation of `addGlobalStyleToComponents` (core `CONTEXT.md`) applies to scoped output too.
- `ssrMode()` uses `test.info()` and throws outside a test body.
- **Known limit:** scoped SSR needs a prod-mode client build. The Stencil dev runtime (`stencil build --dev`, `pnpm start`) doesn't adopt scoped markup into the shadow root, so `🧬 SSR / Scoped` fails against it (13+ components). CI builds with turbo (prod) and passes. Locally: `pnpm --filter @helvetia-design/core build`, serve `www` (`node web-server.js`) on another port with `BASE_URL`. Consumers ship production builds, so they are unaffected.
