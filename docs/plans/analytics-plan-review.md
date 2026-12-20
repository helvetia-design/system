# Plan review — `@helvetia-design/analytics`

Standard: the plan's own `## Decisions` (L169-196). No brief exists (package, not a component), so
pass 1 compares the restatement with the Decisions section, and the proposals above it count
only where Decisions leaves them alone.

## Restated (pass 1)

A new workspace package `packages/analytics`, published publicly in the normal release flow. It
has no runtime dependency on core. `trackDsEvents({ adapters, events?, pick? })` adds capture-phase
listeners on `document` for a fixed allowlist of `ds*` event names, mapped to 8 actions. A record
(`DsTrackingRecord`) is made only when the origin (`composedPath()[0]`) or one of its light-DOM
ancestors has `data-tracking-id`. Events that start inside another component's shadow root are
skipped. Ancestor `data-tracking-*` attributes are merged into `context`, and the ids go into
`path`. `detail` is never copied unless a `pick` returns data. The Adobe adapter (ACDL push) and
the GA4 adapter (dataLayer or gtag) ship with the package; any other adapter is a function.
Native clicks, consent, page views and closed shadow roots are out. Phase 1 (contract and
adoption sign-off) is a hard gate before any code.

Mismatch with Decisions: the body text still describes the pre-decision behaviour in places
(findings 1-3).

## Findings

| # | Pass | Severity | Where | Problem | Suggested fix |
| - | ---- | -------- | ----- | ------- | ------------- |
| 1 | 2 | major | Risks L142-146 vs Decision 5 L182-185 | The "Events from inner components" risk says both records are produced and that rules filter them. Decision 5 skips inner-shadow events. The risk is now stale, and the example is wrong too: `pagination.tsx` renders no `ds-button`. Its only event is `dsChange` (`pagination.tsx:173`). | Remove the risk or restate it as "covered by Decision 5". Use a real example: `toast`/`snackbar`/`modal`/`drawer`/`tag`/`notification`/`file-upload`/`counter`/`card-actions` render `ds-*` children in shadow. |
| 2 | 1 | major | Decisions proposed 5 L40-41, Phase 2 L130-132 vs Decision 5 | Proposal 5 picks `composedPath()` because `closest()` stops at shadow boundaries. Decision 5 limits the walk to the origin's light-DOM ancestors, so that reason no longer holds. It is also unclear whether the walk goes through slots, e.g. a `ds-button` slotted in `ds-card`, where `composedPath()` passes through the card's shadow internals. The phase 2 test "shadow DOM lookup" no longer says what it tests. | State one ancestor-walk rule (composedPath with shadow-internal nodes filtered out, or `closest` plus host hops). Rename the phase 2 tests to "skip inner-shadow origin", "slotted origin keeps ancestor ids" and "id on host of slotted child". |
| 3 | 3 | blocking | Decision 5 L182-185 | "Originate inside another component's shadow root" is not defined. If the test is `getRootNode() instanceof ShadowRoot`, every `ds-*` inside an app's own shadow root is silently untracked: Angular `ViewEncapsulation.ShadowDom`, Lit or AEM web components. If the test is "shadow host tag starts with `ds-`", it is a different rule. | Decide and write it down: skip only when the root's host is a `ds-*` element (recommended), or skip any shadow root and record that as a known limit. Add a test for an app-shadow host. |
| 4 | 3 | blocking | API L61 `events: { dsChange: false }`, "or remap" | The remap shape is undefined (`{ dsX: 'click' }`?). It is also undefined whether `events` can add names that are not in the default map, for example `dsCarouselItemSelect`, `dsIncrease`/`dsDecrease` (counter) or `dsActivate`. `action` is a closed union (L74), so a remap to a custom action does not type-check. | Define `events: Partial<Record<string, DsTrackingAction \| false>>`, allowing additions (still an allowlist, because the consumer names each event). Say whether `action` stays closed. |
| 5 | 2 | major | Decisions proposed 2 L31-33 + 4 L36-39 | Opt-in through any ancestor means one `data-tracking-id="hero"` on an AEM section wrapper turns on every allowlisted event below it. That includes `dsClick` on form fields (`input.tsx:379`, `select.tsx:286`, `textarea.tsx:272`, `datepicker.tsx:390`, `slider.tsx:295`, `number-input.tsx:289`), which fires on each click into a field. That works against the "keeps noise out" reason given for the decision. | Either require the id on the origin or its nearest ancestor within N levels, or drop field `dsClick` from the default `click` row and document "ancestor id tracks everything below". Put the choice in Decisions. |
| 6 | 2 | minor | Default map L86-95 | Shipped interactive events that are neither mapped nor listed as excluded: `dsCarouselItemSelect`, `dsIncrease`, `dsDecrease`, `dsInputClick`, `dsMenuOpenStart`/`dsMenuCloseStart`, `dsActivate`/`dsDeactivate` (line-chart), `dsValidityChange`. `dsSelect` comes only from `line-chart.tsx:698` (a chart point), which the table does not say. | Add an "excluded on purpose" row next to L43 and note the source component per mapped event. |
| 7 | 3 | major | Adapters L103-110 | Collisions and naming are undefined. In Adobe, `...context, ...data` spread after `component`/`trackingId` can overwrite them (e.g. `data-tracking-component`). In GA4 there is no rule for turning `data-tracking-foo-bar` into a param name (`ds_foo_bar`?) and no separator for the `path` join. GA4 param values are capped at 100 chars, so long paths are cut. | Define key derivation (dataset camelCase, then snake_case with `ds_` prefix), the order of precedence (reserved keys win), the path separator and the truncation behaviour. |
| 8 | 3 | minor | GA4 L109-110 | `ga4({ gtag: true })` gives no behaviour for when `window.gtag` is missing (drop, queue or fall back to `dataLayer`). | State it; the test asserts it. |
| 9 | 3 | major | Decision 4 L181, Decisions proposed 1 L29-30 | "Same release flow" hides two choices. `.changeset/config.json` has `"fixed": [["@helvetia-design/*"]]`, so analytics ships at core's version and gets a major with every core major. The package skeleton is also undefined: build tool for the `./adobe` and `./ga4` subpath exports, ESM/CJS, types, test runner, turbo pipeline. The nearest sibling, `packages/context/package.json`, is not a TS library, so there is no pattern to copy. | Either accept the fixed group or exclude the package explicitly. Name the build (e.g. plain `tsc` with an `exports` map) and the test runner (Vitest, as in the repo). |
| 10 | 3 | minor | L97-99 vs Decisions proposed 1 L30 | The test "every map name exists in core" needs core at test time. The plan says no dependency on core but does not say how the test reads it: `devDependency` plus `components.d.ts` `HTMLElementEventMap` entries (`components.d.ts:5094`, `:5624`), or a file path. `pick` typing has the same gap: without core types `detail` is `unknown`, so the example `detail.name` (L62) does not compile. | Add `@helvetia-design/core` as a devDependency and type-only import, or type `pick` as `(detail: any)`. Write down which. |
| 11 | 2 | minor | Policy L123-124 | `docs/ARCHITECTURE.md:470-471` already lists event removal and name change as major. Only "changing `detail`" is new, and it belongs in the Major list (L463-477), not under the Deprecation Policy (L479). | Reword to "add `detail` shape change to the Major list". |
| 12 | 2 | minor | Decision 9 L194-196 | The plan asks to "check core's shadow config". Done here: all core components use open shadow (`shadow: true` or `{ delegatesFocus: true }`), and `data-label`/`data-value` use `shadow: false`. The real closed-root risk is in consumer code: with retargeting, `composedPath()[0]` becomes the closed host, so `component` names a non-DS element and Decision 5 may not skip it. | Replace the check task with the result and add a sentence on consumer closed roots to the guide. |
| 13 | 2 | minor | Phase 4 L134-135 | The demo covers only `integration-angular` and `integration-react`. The "no `document` on the server" path (phase 2) has no integration check, although `integration-ssr` and `integration-next` exist. | Add one SSR import smoke test in `integration-ssr` or `integration-next`. |
| 14 | 3 | minor | Record L77-79 | It is not said whether `context` keys are the raw attribute suffix (`foo-bar`) or dataset camelCase (`fooBar`). It is also not said whether `path` includes ids from wrappers outside the light-DOM walk (see finding 2). | Specify the key form; give one example record with context. |

## Checked clean

- 141 `@Event` declarations in core (L17): confirmed. None sets `bubbles` or `composed` to false.
- Every name in the default map exists in core (`dsSelect`, `dsActivate` and `dsDeactivate` through `eventName:` options in `line-chart.tsx`, `dsChange` also on `pagination.tsx:173`).
- `ds-close` and `ds-card` declare no `@Event` (Decision 1 and Risks hold).
- Overlay naming mix (`dsDidPresent`, `dsOpened`, `dsMenuOpenEnd`) matches the source.
- `apps/integration-angular` and `apps/integration-react` exist. Changesets publish with `access: public` (Decision 4 is possible).
- No `tracking` prop and no core code change. This is consistent across Not in scope, Alternatives and Changes outside.
- Decisions 3, 7 and 8 (gate, draft Adobe names, owner checklist) are consistent with Phase 1.

## Could not verify

- Whether `adobeDataLayer` pre-creation as an array (L105-106) matches the current ACDL docs. This needs an external source; no line in the repo covers it.
- Whether any DS component calls `stopPropagation` on its own events (capture phase makes this moot for the library, but not for an app that listens in bubble phase).
- `InputClickDetail` and the other `*ClickDetail` payloads for personal data. Not needed while `detail` is never copied, but relevant to the `pick` warning.
