# Plan: substeps for `ds-steps` (APL `process-steps` migration)

Ticket: [GROUPTEHDS-273](https://helvetia-baloise.atlassian.net/browse/GROUPTEHDS-273)
Decision record: [ADR-0044](../adr/0044-substeps-are-an-uncoordinated-sub-component.md)
Component context: `packages/core/src/components/navigation/steps/CONTEXT.md`

This plan is self-contained. Everything needed from the APL source is inlined below — you do
**not** need a checkout of `osui-ux-ng-material` to execute it.

## Where to work

Base branch: `feature/apl-migration-skills-baseline` (it carries
`.claude/skills/ds-migrate-from-apl/`; it is level with `main`).

```bash
git fetch origin
git checkout -b feature/GROUPTEHDS-273-steps-substeps origin/feature/apl-migration-skills-baseline
pnpm install
```

The documents this plan refers to (this file, the ADR, the component `CONTEXT.md`) are already
committed on that branch. First push needs `git push -u origin feature/GROUPTEHDS-273-steps-substeps`,
because the branch tracks the baseline branch, not a remote of its own.

## Scope

**In scope**

1. **Substeps** — rows under the current step, holding arbitrary consumer content.
2. **Anchors** — the same feature. The ticket's "anchors" means the substep links jump to the
   matching heading on the page; nothing in the component restricts a substep to a link, let
   alone an in-page one.

Steps-as-page-links (`ds-steps` navigation mode) already ships and is documented and
visually tested. It needs no work.

**Out of scope** — do not build, do not sneak in:

numbers-only steplist (`--numbers-only`), the collapse toggle
(`__toggle-button--expanded/collapsed`), the responsive flip (`__responsive`), step-label
wrapping (`__step-wrap-label`), APL status marks and the external badges
(`aria-labelledby="warning|error|success|declined|info"`), drawer composition
(`mat-drawer` around the steplist), substeps in horizontal or panels mode.

## Gap analysis (done — recorded here so it is not redone)

APL `process-steps` ships **zero TypeScript**. It is one SCSS file plus two theme partials
overriding Angular Material's `mat-stepper` internals. Of its feature surface, `ds-steps`
already covers: vertical and horizontal steplists, `done` / `invalid` / `disabled` / `hidden`
states, the four accent colors, and anchor-based navigation. The only real gap is substeps.

`panels` mode cannot host substeps: `ds-steps` renders `<slot/>` for panels **after** the whole
steplist, so there is no between-steps content area for APL's interleaved layout. Vertical
navigation mode is the only place substeps belong.

### APL substep spec, inlined

From `projects/ux-ng-material-theme/overwrites/process-steps/process-steps.scss`:

```scss
.uxngm-process-steps__substep--inactive,
.uxngm-process-steps__substep--active {
  padding-left: 50px;        // text indent, measured from the step wrap's left edge
  margin-top: 12px;
  margin-bottom: 10px;
  background-repeat: no-repeat;
  background-size: 1rem;     // the dot icon's box; the painted dot is much smaller
  background-position: 7px 2px;
  font-size: 1rem;
}
.uxngm-process-steps__substep--active {
  background-image: url(icon(dot, $step-icon-toggle-active-color));
  color: $step-label-selected-color;
  a { color: $step-label-selected-color; }
}
.uxngm-process-steps__substep--inactive {
  background-image: url(icon(dot, $step-icon-toggle-color));
  color: $step-label-color;
  &:hover {
    background-image: url(icon(dot, $step-icon-toggle-hover-color));
    color: $step-header-hover-text-label-color;
  }
  a {
    color: $step-label-color;
    &:hover { color: $step-header-hover-text-label-color; }
  }
}
```

Resolved through `theme/_helvetia26.scss` (the current brand):

| APL variable                        | Value             | Means                     |
| ----------------------------------- | ----------------- | ------------------------- |
| `$step-label-color`                 | `$color-primary-4`| substep text, inactive    |
| `$step-label-selected-color`        | `$color-primary-5`| substep text, active      |
| `$step-icon-toggle-color`           | `$color-primary-5`| dot, inactive             |
| `$step-icon-toggle-active-color`    | `$color-primary-5`| dot, active               |
| `$step-icon-toggle-hover-color`     | `$color-light-blue-5` | dot, hover            |
| `$step-header-hover-text-label-color` | `$color-light-blue-5` | text, hover         |

Plus `.uxngm-process-steps__substep--active { @include defaultFontBold; }`.

Three things worth knowing from that table:

- **The dot is the same color in both states.** Active differs only by bold text one ramp step
  darker. Do not invent a second marker color.
- **The style sits on the container, not on a link.** The `a {}` blocks are nested and
  conditional. Substep content is arbitrary.
- **The 50px indent is from the step wrap's left edge**, and APL's circle is 40px wide, so the
  text lands roughly on the step label and the dot (7px–23px) lands roughly under the circle, on
  the connector line. That is the alignment to reproduce, not the literal pixel values.

## Decisions

Agreed in the design session; 1–10 are settled, A–C are refinements this plan adds where
implementation detail forced the issue.

| #   | Decision                                                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------- |
| 1   | Substeps and "anchors" are one feature. Substep content is **arbitrary** — not required to be a link.                   |
| 2   | **Navigation mode only.** Substeps render directly below their parent step. No panel machinery.                          |
| 3   | New sub-component **`ds-substep`**, slotted into **`slot="substep"`** on `ds-step`, state prop **`current`**.            |
| 4   | `ds-substep` is **dumb** — no parent coordination; the consumer sets `current`. (ADR-0044)                               |
| 5   | Substeps visible **only under the current step**, enforced as CSS on `ds-step`'s own wrapper — depth-agnostic.           |
| 6   | **Real list semantics** — shadow `<ul>` in `ds-step`, `role="listitem"` on `ds-substep`.                                 |
| 7   | **Grouping** via `ds-accordion-list` (ADR-0042), substeps in its `content` slot.                                         |
| 8   | **Vertical only.** No substeps in a horizontal steplist.                                                                 |
| 9   | No Figma exists → derive styling from the APL SCSS above, snapped to DS tokens. Record deviations for the designer.      |
| 10  | Out of scope as listed above.                                                                                            |
| A   | `ds-substep` gets `marker: 'dot' \| 'none'` (default `dot`). The grouped shape needs a list row that paints no dot of its own; `marker` matches `ds-accordion-list`'s own vocabulary. |
| B   | `role="listitem"` is conditional — only when the substep is a **direct child of its `ds-step`**. Inside a group its owning element is the accordion's content panel, which is not a list, and a listitem outside a list is an axe violation. |
| C   | `ds-steps`' current-step scan must be scoped to `:scope > [aria-current]`. A `ds-substep[current]` reflects `aria-current="true"`, and the existing descendant query would make its step the current page. |

## Target API

### `ds-substep` (new)

```
tag: ds-substep   shadow: true   folder: packages/core/src/components/navigation/steps/substep/
```

**Props**

- `current: boolean` (default `false`, reflected). The substep the user is on. Bold text, one
  ramp step darker. Reflects `aria-current="true"` on the host. Not enforced to be unique, not
  read by any parent.
- `marker: 'dot' | 'none'` (default `'dot'`). `none` suppresses the dot; use it on the row that
  wraps a `ds-accordion-list`.

**Events / Methods:** none.

**Slots:** default — arbitrary content. A link is the normal case but not required.

**Parts:** `marker` (the dot). The content is slotted, so it needs no part.

No `index`, `done`, `invalid`, `disabled`, no `@internal` props, no i18n. A substep is a styled
row, not a step.

### `ds-step` (changed)

- New slot `substep`, rendered inside `<ul part="substeps">`, **navigation + vertical only**.
- New `@State() hasSubsteps` set from the `substep` slot's `slotchange`. The wrapper is not
  rendered when nothing is assigned, so existing markup, SSR output and visual snapshots are
  untouched.
- Warn once (`console.warn`, matching the existing `labelWarned` / `linkWarned` pattern) when
  substeps are slotted but the step is in panels mode or in a horizontal steplist, and render
  nothing.
- Host class `has-substeps` for the CSS.

### `ds-steps` (changed)

- `updateChildren()`: `steps.find(s => s.querySelector('[aria-current]'))` becomes
  `steps.find(s => s.querySelector(':scope > [aria-current]'))` (decision C). Nothing else
  changes — `ds-steps` stays unaware substeps exist.

## Implementation steps

Order matters: tokens before styles, behavior tests before behavior.

**1. `ds-steps` scan fix.** The one-line `:scope >` change in `steps/steps.tsx`, plus a
regression test (see test plan). Do this first and in isolation — it is a real bug independent of
substeps and must not be buried in the feature diff.

**2. Tokens.** Add a `Steps.Substep.*` group to `packages/tokens/tokens/Base.tokens.json`,
declare the locals and `@prop` docs in `steps/steps.host.scss` beside the existing
`--_steps-*` block (custom properties inherit through the shadow boundary, which is how
`step.host.scss` already reads them — `substep.host.scss` declares nothing of its own), then run
`pnpm tokens && pnpm styles`. Consider delegating to the `token-engineer` agent; it owns naming
and the Global/Alias/Component layering.

Target set, with the APL reference for each:

| Token                                   | Intent                      | APL reference                           |
| --------------------------------------- | --------------------------- | --------------------------------------- |
| `--ds-steps-substep-color-base`         | text, inactive              | `$color-primary-4`                      |
| `--ds-steps-substep-color-current`      | text, current               | `$color-primary-5`                      |
| `--ds-steps-substep-color-hover`        | text and marker, hover      | `$color-light-blue-5`                   |
| `--ds-steps-substep-marker-color`       | dot, both states            | `$color-primary-5`                      |
| `--ds-steps-substep-marker-size`        | dot diameter                | painted dot inside a 1rem icon box      |
| `--ds-steps-substep-marker-gap`         | dot → text                  | derived from the 50px indent            |
| `--ds-steps-substep-gap`                | row → row                   | 22px (10px + 12px margins)              |
| `--ds-steps-substep-typo-base`          | text                        | `1rem`                                  |
| `--ds-steps-substep-typo-current`       | text, current (bold)        | `defaultFontBold`                       |

Rules that apply: one typography token per text part (ADR-0037) — hence two `typo` tokens, not a
`font-weight` override. Reuse the existing `--ds-list-marker-*` **values** where they match so the
dot matches DS unordered lists, but do not `var()` another component's token; the Component layer
references Alias/Global only. Do not hardcode; `pnpm lint` runs `ds-token-check`.

**3. Behavior tests.** Write them before the component (repo convention). See the test plan.

**4. `ds-substep`.** `substep.tsx` + `substep.host.scss` in the new `substep/` folder.

Render:

```tsx
render() {
  // A substep is a list item only when the shadow <ul> of its own ds-step owns it.
  const isListItem = this.el.parentElement?.tagName === 'DS-STEP'
  return (
    <Host role={isListItem ? 'listitem' : null} aria-current={this.current ? 'true' : null}
          class={{ 'is-current': this.current, 'has-marker': this.marker !== 'none' }}>
      {this.marker !== 'none' && <span class="marker" part="marker" aria-hidden="true" />}
      <slot />
    </Host>
  )
}
```

`this.el.parentElement` is read-only context, not coordination — precedent: `hasPanels()` in
`step.tsx`.

**5. `ds-step` wrapper and layout.** In `step.tsx`'s navigation branch, after the slotted link:

```tsx
{this.vertical && this.hasSubsteps && (
  <ul class="substeps" part="substeps">
    <slot name="substep" onSlotchange={this.handleSubstepSlotChange} />
  </ul>
)}
```

Layout contract in `step.host.scss` — honor it exactly, the visual test is the arbiter:

- `:host(.is-navigation.is-vertical)` becomes a two-column grid: `grid-template-columns: auto 1fr`,
  `align-items: center`. Circle in column 1 row 1, `::slotted(a)` in column 2 row 1, `.substeps`
  spanning row 2. Row 1 reproduces today's `flex-direction: row; align-items: center` exactly, so
  a step **without** substeps must render pixel-identically — if a baseline moves, fix the CSS,
  do not accept the new snapshot.
- The **marker aligns with the vertical connector line**, which `ds-steps` draws at
  `--_steps-circle-size / 2` (and `--_steps-circle-size-sm` under `@include mobile`). Mirror both.
- The **substep text aligns with the step label**, i.e. with column 2.
- Visibility: `.substeps { display: none }`, `:host(.is-selected) .substeps { display: grid }`
  (or `block` + `gap` on the list). Nothing else. This hides grouped substeps for free.
- Reset the `<ul>`: `margin: 0; padding: 0; list-style: none`.

**6. `substep.host.scss`.** Marker as a `.marker` span (not a `background-image` — the APL's
inline SVG does not survive the token pipeline): a `--ds-steps-substep-marker-size` square with
`border-radius: 50%`, `background-color: var(--_steps-substep-marker-color)`, vertically aligned
to the first text line (`margin-top` on the cap-height, not `align-items: center` — a two-line
substep must keep its dot on line 1). Hover applies to the host, not only to a nested `a`, so
plain-text substeps also respond; keep the nested `::slotted(a)` rules for color inheritance and
`text-decoration: none`. Current state: `typo-current` + `color-current`. Transition colors with
`--ds-alias-motion-duration-base` / `--ds-alias-motion-easing-move`, matching `step.host.scss`.

**7. Playwright page object.** `packages/playwright/src/lib/components/steps.po.ts`: add
`substep(step: string, nth: number)`, `assertSubstepCurrent`, `assertSubstepsVisible`,
`assertSubstepsHidden`.

**8. Docs.** `apps/storybook/src/components/navigation/steps/`:

- `2-Usage.mdx` — a Substeps section: the flat shape, the grouped shape, "only under the current
  step", "vertical navigation only", "the consumer sets `current`".
- `3-Variants.mdx` — a Substeps block beside the existing navigation variants.
- `4-Styling.mdx` — the new `--steps-substep-*` custom properties.
- `5-Accessibility.mdx` — `aria-current="step"` on the step's link vs `aria-current="true"` on the
  current substep; the list semantics and why a grouped substep has no `listitem` role.
- `6-Testing.mdx` — the new variants.
- `ds-substep` is a sub-component: **no page, no tab, no `doc-config` entry** of its own
  (`packages/core/CONTEXT.md`, Sub-component).
- `apps/storybook/src/assets/data/components.json` and `tags.json` are **generated** by
  `scripts/build-docs.mjs` from `packages/core/docs/` — do not hand-edit.
- **No Figma component exists for substeps** (decision 9). Do not author `substep.figma.md` or
  `substep.figma-validation.md`; `ds-substep` is not in the Figma library yet. Check that
  `pnpm docs` does not require them, and if a check does, report it rather than inventing a
  Figma frame.

**9. Changeset.** `pnpm changeset` → **minor** on `@helvetia-design/core` (new component +
new slot; the `:scope >` fix is a patch-level bug fix that rides along, mention it in the body).

## Test plan

Files under `packages/core/src/components/navigation/steps/test/`.

**`steps.variants.ts`** — append two variants; visual and SSR tests iterate the list
automatically:

```ts
'navigation-vertical-substeps',
'navigation-vertical-substeps-grouped',
```

**`steps.visual.html`** — one `<section data-testid="…">` per new variant. The grouped one uses
`ds-substep marker="none"` + `ds-accordion-list open`. Include a two-line substep in one of them
so the marker's first-line alignment is covered.

**`steps.component.play.ts`**

- substeps are hidden under a non-current step and visible under the current one;
- moving `aria-current="step"` to another step's link moves which substeps show;
- **regression (decision C):** a `ds-substep[current]` inside step 2 does **not** make step 2 the
  current step while step 1's link has `aria-current="step"`;
- `marker="none"` renders no `[part="marker"]`;
- a substep that is a direct child of `ds-step` has `role="listitem"`; one inside a
  `ds-accordion-list` has no `role`;
- substeps slotted in a horizontal steplist render nothing and warn once;
- substeps slotted in panels mode render nothing and warn once;
- grouped substeps hide with the wrapper when their step stops being current.

**`steps.a11y.play.ts`**

- axe passes on both new variants — specifically no `listitem`-outside-`list` and no
  `list`-with-a-non-`listitem`-child finding;
- the current substep exposes `aria-current="true"`;
- the step's own link keeps `aria-current="step"` and the `nav` keeps its label;
- substep links are reachable in DOM order after their step's link; no roving tabindex, no
  arrow-key handling (navigation mode has none).

**Snapshots.** Run `pnpm play:visual` **before** touching `step.host.scss` to confirm a green
baseline, then again after. Only the two new variants may produce new snapshots; the seven
existing ones must stay unchanged. `pnpm play:update` is for the new variants only.

## Verification

```bash
pnpm tokens && pnpm styles   # after the token step
pnpm core                    # build core
pnpm build                   # full build (needed before Playwright)
pnpm lint                    # includes ds-token-check
pnpm format
pnpm play:components
pnpm play:a11y
pnpm play:visual
pnpm docs
pnpm test
```

Done means: all of the above green, the seven pre-existing `steps` visual snapshots byte-identical,
and the diff touching only — `steps/steps/steps.tsx` (one line), `steps/step/step.tsx`,
`steps/step/step.host.scss`, `steps/steps/steps.host.scss` (token locals + `@prop` docs),
`steps/substep/*` (new), `steps/test/*`, `packages/tokens/tokens/Base.tokens.json`,
`packages/playwright/src/lib/components/steps.po.ts`,
`apps/storybook/src/components/navigation/steps/*.mdx`, the changeset, and the three documents
this plan belongs to.

## For the designer

No Figma exists for process steps, so these were derived from the APL CSS and need a review.
List them in the PR body:

1. **The dot is a token-built circle, not APL's inline SVG icon.** Size and color come from
   `--ds-steps-substep-marker-*`, aligned with DS unordered-list markers.
2. **Alignment is relative, not APL's literal 50px / 7px.** Marker on the connector line, text on
   the step label. It survives the mobile circle size; APL's pixels would not.
3. **Row spacing is snapped to the DS spacing scale.** APL's effective 22px gap
   (10px + 12px asymmetric margins) is not on the scale.
4. **Hover applies to the whole row**, not only to a nested `<a>`, so plain-text substeps also
   respond. APL only styled the link.
5. **The current substep is bold text one ramp step darker, with the same dot color as inactive**
   — this is APL's behavior, and it is a weak signal. Flag whether the dot should differ.
