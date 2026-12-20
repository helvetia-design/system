# Plan — `@helvetia-design/analytics`

Status: draft for review, 2026-12-16. Nothing is built yet.

## Goal

One small, vendor-neutral library that listens to the `ds*` events of the design system
components on `document`, turns them into one normalised tracking record and hands that record
to adapters. Adapters for Adobe (Adobe Client Data Layer) and Google Analytics 4 ship with it;
any other tool is a five-line function.

The components themselves get no tracking code. The website (AEM) and standalone applications
use the same library and differ only in the adapter they pass in.

## What we know from the code

- Core has 141 `@Event` declarations. All use the `ds` prefix and none sets `bubbles: false` or
  `composed: false`, so every event reaches `document`.
- There is no tracking code in the repository today.
- Payloads are typed per component (`ButtonClickDetail`, `SelectChangeDetail`, …). Form
  components carry the field value in `detail`, which is personal data in an insurance form.
- Event names are not uniform across overlays: `dsOpened` / `dsClosed`, `dsDidPresent` /
  `dsDidDismiss`, `dsToggle`.
- Components with no event of their own that people will want to track: `ds-card`, `ds-close`,
  plain links. They only produce a native `click`.

## Decisions proposed

1. **New package `packages/analytics`, published as `@helvetia-design/analytics`.** Not part of
   `core`. No runtime dependency, not even on `core`: it only knows event names as strings.
2. **Opt-in by attribute.** An interaction is tracked only if the emitting element or one of its
   ancestors carries `data-tracking-id`. No attribute, no record. This keeps noise and
   accidental tracking out.
3. **`data-tracking-id` is a plain host attribute, not a component prop.** It works on every
   component and on plain HTML without touching core.
4. **Context comes from ancestors.** Every `data-tracking-*` attribute found on the way up is
   merged into the record (nearest wins), and the chain of ids is kept as a path. AEM sets
   `data-tracking-id="hero"` on a wrapper and `data-tracking-id="cta"` on the button; the record
   says `path: ['hero', 'cta']`.
5. **Lookup uses `event.composedPath()`,** not `closest()`. `closest()` stops at a shadow
   boundary; `composedPath()` does not. The emitting component is `composedPath()[0]`. Decision 10
   fixes which nodes of the path count.
6. **Allowlist, never a wildcard.** The library listens only to the event names in its map.
   `dsFocus`, `dsBlur`, `dsInput`, `dsKeyPress`, `dsWill*` and `dsDidLoad` are not in the map.
7. **No values by default.** `detail` is never copied into the record. A consumer who needs a
   value passes a `pick` function for that one event and owns the privacy review for it.
8. **An adapter is a function** `(record) => void`. No class, no registration, no plugin system.
9. **Consent stays outside.** The adapters only push to a data layer; the tag manager decides
   what leaves the browser. The library has no consent logic.
10. **Listeners attach in the capture phase** on `document`, so an application that calls
    `stopPropagation()` does not silently lose tracking.

## Public API

```ts
import { trackDsEvents } from '@helvetia-design/analytics'
import { adobeDataLayer } from '@helvetia-design/analytics/adobe'
import { ga4 } from '@helvetia-design/analytics/ga4'

const stop = trackDsEvents({
  adapters: [adobeDataLayer()],          // or [ga4()], or [record => myTool.send(record)]
  events: { dsChange: false },            // optional: switch off or remap single events
  pick: { dsTabSelect: detail => ({ tab: detail.name }) }, // optional, opt-in values
})

stop() // removes all listeners
```

One call at application start. No Angular or React wrapper is needed.

### The record

```ts
interface DsTrackingRecord {
  action: 'click' | 'change' | 'open' | 'close' | 'toggle' | 'select' | 'navigate' | 'upload'
  component: string            // 'ds-button'
  eventName: string            // 'dsClick'
  trackingId: string           // nearest data-tracking-id
  path: string[]               // all ids from outermost to nearest
  context: Record<string, string> // merged data-tracking-* attributes, without the id
  data?: Record<string, unknown>  // only what a pick function returned
}
```

### Default event map

| Action     | Events                                             |
| ---------- | -------------------------------------------------- |
| `click`    | `dsClick` (not on form fields, see Decision 12), `dsActionClick`, `dsCloseClick` |
| `change`   | `dsChange` (no value)                              |
| `open`     | `dsDidPresent`, `dsOpened`, `dsMenuOpenEnd`        |
| `close`    | `dsDidDismiss`, `dsClosed`, `dsMenuCloseEnd`       |
| `toggle`   | `dsToggle`                                         |
| `select`   | `dsTabSelect`, `dsStepSelect`, `dsSelect`          |
| `navigate` | `dsNavigate`                                       |
| `upload`   | `dsFilesAdded`, `dsFilesRemoved`, `dsRejectedFile` |

The map hides the naming differences between overlays from the consumer. A unit test checks
that every name in the map still exists in core, so a renamed event fails the build instead of
silently dropping tracking.

### Adapters

- **Adobe** — `adobeDataLayer()` pushes
  `{ event: 'ds:click', eventInfo: { component, trackingId, path, ...context, ...data } }` to
  `window.adobeDataLayer`. The array is created if it does not exist, which is the documented
  way to push before the data layer script has loaded.
- **GA4** — `ga4()` pushes `{ event: 'ds_click', ds_component, ds_tracking_id, ds_path, … }` to
  `window.dataLayer` for Google Tag Manager. Names are snake_case and the path is joined to one
  string, because GA4 parameters are flat. `ga4({ gtag: true })` calls `gtag('event', …)`
  instead, for sites without a tag manager.
- **Anything else** — write the function inline. The docs show Matomo as an example.

Event and field names of the Adobe adapter have to be agreed with the analytics team before
release; they own the rules in Adobe Tags that read them.

Excluded on purpose (not in the map; a consumer can add them through `events`): `dsFocus`,
`dsBlur`, `dsInput`, `dsKeyPress`, `dsWill*`, `dsDidLoad`, `dsInputClick`, `dsMenuOpenStart`,
`dsMenuCloseStart`, `dsValidityChange`, `dsCarouselItemSelect`, `dsIncrease`, `dsDecrease`,
`dsActivate`, `dsDeactivate`. `dsSelect` comes only from a `ds-line-chart` point.

## Changes outside the new package

- **Core, code:** none for the first release.
- **Core, follow-up audit:** go through every interactive component and note where a trackable
  interaction has no event. Each gap becomes a normal `ds-feature` request.
- **Docs:** one Storybook guide "Analytics": how to set `data-tracking-id`, the event map, the
  privacy rule, the two adapters, a custom adapter.
- **Policy:** `docs/ARCHITECTURE.md` already lists event removal and renaming as major. Add
  "changing the shape of an event's `detail`" to that Major list (not to the deprecation policy).

## Phases

1. **Agree the contract** with the website and analytics team: record shape, Adobe event names,
   attribute name `data-tracking-id`. No code.
2. **Package and listener:** workspace package, `trackDsEvents`, default map, unit tests
   (opt-in, path and context merge, skip inner-shadow origin, slotted origin keeps ancestor ids,
   id on the host of a slotted child, `ds-*` inside an app shadow root is tracked, allowlist,
   `events` additions, `stop()`, no `document` on the server).
3. **Adapters:** Adobe and GA4, each with a test that asserts the pushed object.
4. **Docs and demo:** Storybook guide, one tracked page in `apps/integration-angular` and
   `apps/integration-react`, one SSR import smoke test in `integration-ssr`, changeset.
5. **Event audit in core** and follow-up issues.

Phases 2 and 3 are about 150 lines of code plus tests.

## Risks

- **Events from inner components.** Components such as `toast`, `snackbar`, `modal`, `drawer`,
  `tag`, `notification`, `file-upload`, `counter` and `card-actions` render `ds-*` children in
  their shadow DOM. Their events are skipped (Decision 5 and 10). The phase 5 audit lists the
  components that need a dedicated event instead.
- **Native clicks.** Links and cards have no `ds*` event. See open question 1.
- **Lazy loading.** Events fire only after a component has hydrated. Clicks before that are
  lost; this is the same for every listener-based approach.
- **Session replay and heatmaps (Medallia DXA)** do not use events. They read the DOM and need
  their own shadow DOM support. This library does not help there and the question goes to the
  vendor.

## Not in scope

- Page views, consent handling, user identity, loading any vendor script.
- A `tracking` prop on components.
- A generic "send everything" mode.

## Alternatives considered

- **Documentation only, with a copy-paste listener.** Cheapest, and enough if the website stays
  the only consumer. Rejected because a second team would copy the snippet and the privacy rule
  with it.
- **Listener inside `ds-root`.** Ties core to tracking and makes it impossible to leave out.
- **Tracking prop on every component.** More than fifty components to change for something a
  host attribute already does.

## Decisions

Settled 2026-12-16 in the grilling session. They override the proposals above where they differ.

1. **Native `click` is out of v1.** Links and cards stay untracked at first. The phase 5 audit
   lists them (`ds-card`, `ds-close`, plain links) and each gap becomes a `ds-feature` request.
2. **Attribute name is `data-tracking-id`,** with `data-tracking-*` for context. The website team
   confirms it in phase 1.
3. **Website team adoption is unknown.** Phase 1 is a hard gate: no code until the website and
   analytics teams confirm they use the package, the record shape and the attribute name. If they
   keep their own AEM listener, build only the core listener and GA4 adapter and defer the Adobe
   adapter.
4. **Publish to public npm** with the other packages, same release flow.
5. **No duplicate records from inner components.** A record is created only when the event
   origin (`composedPath()[0]`) or its light-DOM ancestors carry the tracking id. Events that
   originate inside another component's shadow root are skipped. Phase 2 tests cover this; the
   phase 5 audit lists only real gaps.
6. **`dsChange` stays value-free.** Consumers use `pick` for values. The Storybook guide shows a
   `pick` example with a personal-data warning.
7. **Adobe names `ds:click` + `eventInfo` are a draft.** The analytics team signs off in phase 1.
8. **Phase 1 owner is the plan author.** They ask the website and analytics teams. Checklist:
   - Attribute name `data-tracking-id` and `data-tracking-*` context.
   - Record shape (`DsTrackingRecord`).
   - Adobe event and field names (`ds:click`, `eventInfo`).
   - Adoption: do they use the package or keep their AEM listener (decision 3).
9. **Closed shadow roots are unsupported.** `composedPath()` only sees inside open roots. Stencil
   defaults to open. Check core's `shadow` config before phase 2 and state the limit in the
   Storybook guide.
10. **"Inside another component's shadow root" means: the root's host is a `ds-*` element.** An
    event is skipped only then. A `ds-*` inside an app's own shadow root (Angular `ShadowDom`,
    Lit, AEM web components) is tracked. The ancestor walk uses `composedPath()` and ignores nodes
    that sit inside a `ds-*` shadow root; a slotted child keeps the ids of its light-DOM
    ancestors. Test: an app-shadow host.
11. **`events` option:** `Partial<Record<string, DsTrackingAction | false>>`. `false` switches an
    event off, an action string remaps it, and a name outside the default map adds it. It stays
    an allowlist because the consumer names every event. `action` stays a closed union.
12. **Field `dsClick` is not in the default `click` row** (`input`, `select`, `textarea`,
    `datepicker`, `slider`, `number-input`). The guide states: "an id on an ancestor tracks every
    allowlisted event below it".
13. **Adapter keys.** Reserved keys (`component`, `trackingId`, `path`) win over `context` and
    `data`. `context` keys are dataset camelCase (`data-tracking-foo-bar` becomes `fooBar`).
    GA4 turns them into snake_case with a `ds_` prefix, joins `path` with `>` and cuts values at
    100 characters. If `window.gtag` is missing, `ga4({ gtag: true })` falls back to `dataLayer`.
    The record example in the guide shows one record with context.
14. **Package skeleton.** The package stays in the fixed changeset group
    `@helvetia-design/*`, so it ships at core's version. Build with plain `tsc` and an `exports`
    map (`.`, `./adobe`, `./ga4`), tests with Vitest. `@helvetia-design/core` is a devDependency
    for the event-name test and for a type-only import that types `pick`. There is no runtime
    dependency.
15. **Shadow config result.** All core components use open shadow DOM (`data-label` and
    `data-value` use none). The remaining closed-root risk sits in consumer code: with
    retargeting, `composedPath()[0]` is then the closed host. The guide says so (Decision 9).
16. **Not verified:** that creating `window.adobeDataLayer` as an array before the script loads
    matches the current Adobe Client Data Layer docs. Check this in phase 3 against the primary
    source.
