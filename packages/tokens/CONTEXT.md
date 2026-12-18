# CONTEXT — packages/tokens (Design Tokens)

This document captures domain language, architectural patterns, and key concepts specific to the design tokens package.

## Overview

**packages/tokens** is the source of truth for all design values (colors, spacing, fonts, shadows, etc.) in the system. It uses **Style Dictionary** to compile human-readable token definitions into multiple output formats:

- CSS variables (`dist/css/base.tokens.css`)
- SCSS functions/variables (`dist/scss/_tokens.scss`)
- JavaScript/JSON (`dist/json/tokens.json`)
- TypeScript types

## What are Design Tokens?

Design tokens are **named, reusable design decisions** stored as data rather than hard-coded values. Instead of writing `background-color: #005EFF` in your CSS, you write `background-color: var(--ds-button-primary-color-background-base)`.

This approach provides:

- **Single source of truth** — designers and developers reference the same values
- **Easy rebranding** — change one token, update everywhere automatically
- **Consistency** — all components automatically stay aligned

## Core Concepts

### Token Definition

A **token** is a named design value that represents a single, reusable design decision. Examples:

- `space-lg` → `1.5rem` (spacing token)
- `color-primary` → `#0066CC` (color token)
- `text-size-base` → `1rem` (typography token)
- `shadow-box-default` → `0 2px 8px rgba(0,0,0,0.1)` (shadow token)

### Four-Layer Architecture

Tokens are organized into four layers, always in this order:

```
Global → Alias → Device → Component
```

Each layer only ever references the layer(s) to its left — a Device token resolves to Alias or
Global, a Component token resolves to Alias, Device, or Global, and Global never references
anything (it's raw values sourced from Figma). Never skip backwards (e.g. Alias referencing
Component) and never reference a layer to your right.

| Layer         | JSON Key       | Purpose                                                                                         | Consumer Access                                     |
| ------------- | -------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| **Global**    | `🌐 Global`    | Raw values (color scales, base sizes)                                                           | ❌ Rarely; only when no Alias/Device fits           |
| **Alias**     | `🔗 Alias`     | Meaningful, non-responsive abstractions                                                         | ✅ **Primary layer** for component/app use          |
| **Device**    | `📱 Device`    | **The responsive layer** — space, text size, and any other value that must switch by breakpoint | ✅ For any value that should respond to breakpoints |
| **Component** | `🧩 Component` | Per-component token overrides                                                                   | ✅ When styling a specific DS component             |

**Flow:** Components reference Alias/Device tokens → resolved to Global values → values come from Figma

Device is where responsiveness lives: **every token carrying the `$extensions.com.helvetia.responsive`
breakpoint map (see "Responsive Tokens" below) must be placed in Device, never in Alias.** Today
that's `Space`, `Text.Size`, and `Container.Space` — but the rule is about the extension, not
that fixed list: if a new token needs to respond to breakpoints, it belongs in Device, full stop.
Everything non-responsive stays in Alias. See `docs/plans/device-token-layer-plan.md` for the
migration that originally split these out of Alias.

### Naming Convention

Token names follow the [EightShapes naming guide](https://medium.com/eightshapes-llc/naming-tokens-in-design-systems-9e86c7444676): move from broad category to specific modifier.

**CSS variable prefix:** All CSS variables start with `--ds-` prefix.

Naming differs by layer:

#### Global Layer

Raw color scales with numbered intensity levels (1–5+):

- Pattern: `--ds-global-[category]-[name]-[number]`
- Examples:
  - `--ds-global-color-primary-1` through `--ds-global-color-primary-5` (lightest to darkest)
  - `--ds-global-color-danger-1` through `--ds-global-color-danger-4`
  - `--ds-global-color-grey-1` through `--ds-global-color-grey-5`

#### Alias Layer

Semantic abstractions for consumers (colors, typography properties other than size, etc.) —
responsive spacing/text-size abstractions live in the Device layer instead, see below:

- Pattern: `--ds-alias-[category]-[subcategory]-[name]`
- Examples:
  - `--ds-alias-background-color-sky` (references `--ds-global-color-sky-2`)
  - `--ds-alias-background-color-info` (references `--ds-global-color-info-3`)
  - `--ds-alias-radius-base` → `0.25rem`

#### Device Layer

Responsive semantic abstractions — same naming shape as Alias, `alias` swapped for `device`:

- Pattern: `--ds-device-[category]-[name]`
- Examples:
  - `--ds-device-space-lg` → `1.5rem` (mobile) / `2rem` (desktop), auto-switching
  - `--ds-device-text-size-base` → `1rem` (mobile) / `1.125rem` (desktop), auto-switching

#### Component Layer

Per-component token overrides for specific use cases:

- Pattern: `--ds-[component]-[property]-[modifier]-[state]`
- Examples:
  - `--ds-button-color-primary-base-text` (button primary state text color)
  - `--ds-button-label-font-family` (button label typography)
  - `--ds-modal-header-border-color` (modal header styling)

#### Spacing Naming

`Space` is a fine name for the raw Global/Alias/Device **scale** (`↔️ Space.2XS`–`4XL`) — at
that level the value is genuinely property-agnostic, reused for margin, padding, and gap alike.
But a Component-layer token names a specific use, so `Space`/`SpaceX`/`SpaceY` is not a valid
name there — it hides which CSS property the token drives. Name it after that property instead:

- **Padding** — `--ds-button-size-base-padding-x`, `--ds-card-padding-base`
- **Gap** — `--ds-tag-size-base-gap`, `--ds-card-gap-base`
- **Margin** — `--ds-text-margin-bottom`

If one token value genuinely drives two different properties (e.g. a badge's gap and its
padding share the same number), split it into two tokens referencing the same value rather than
naming either one `Space` — see `Component.Badge.Size.*.{Gap,Padding}` for the pattern.

This token-naming rule is distinct from the **component CSS variable** suffix convention for
per-side margin/padding (`-m`/`-mx`/`-my`/`-mt`/`-mb`/`-ml`/`-mr` for margin, the same suffixes
with `p` for padding) — that's a `packages/core` concern, see
[[packages/core|packages/core/CONTEXT.md]]'s "Common Component Variables" section.

#### Variant Naming

`Base` has two legitimate meanings in this system, and neither of them is "the default
variant":

- The middle step of a size scale — `SM` / `Base` / `MD` / `LG` / `XL`.
- The idle/resting state within an interaction-state group — `Base` / `Hover` / `Active` /
  `Disabled` (e.g. `Component.Button.Color.Primary.{Base,Hover,Active}`).

When naming the neutral option among a set of **variants** (as opposed to a size step or an
interaction state), don't use `Base` — use:

- **Default** — the neutral/no-special-styling variant, e.g. `Component.Card.Color.Default`
  (sibling to `Primary`, `Success`, `Danger`, …).
- **Primary** — when the variant set expresses an emphasis hierarchy (`Primary`/`Secondary`/
  `Tertiary`), e.g. `Component.Button.Color.Primary`.

`Component.Select.Label.Color.Base` and `Component.FileUpload.Description.Text.Color.Base` are
existing examples of the anti-pattern — both sit alongside semantic variants (`Success`,
`Warning`, `Danger`) and should read `Default`, not `Base`.

### Figma Integration

Each token in `Base.tokens.json` carries a `$extensions.com.figma.variableId` (and, once synced at least once, `$extensions.com.figma.scopes`). A token's `$description` round-trips with Figma's native variable `description` field — Push always writes JSON's `$description` into Figma; Pull only fills it in JSON when JSON's is empty, never overwriting an existing one. **`Base.tokens.json` (and each brand's `*.tokens.json`) in GitHub is the sole source of truth.** Figma Variables are a generated projection of these files. A designer changing a variable in Figma has made a _proposal_, not a fact — it only becomes real once it lands in GitHub via a reviewed pull request. Figma itself never holds a value GitHub doesn't know about once sync has run. When referencing a token by name in Figma, the same name is used in CSS.

Two independent implementations keep this projection in sync, sharing the same vocabulary, `variableId` identity rule, and `.figma-sync-state.json` baseline below — see [ADR-0016](../../docs/adr/0016-github-action-supersedes-plugin-pull.md) for why the direction split this way:

- **The Figma Sync GitHub Action** (`.github/workflows/figma-sync.yml`, `figma-conflict-check.yml`) — automatic, server-to-server via the Figma REST API. Handles Pull (from Code) only, triggered whenever Toky's `toky/update-main` branch merges into `main`. A second token source runs the same scripts from its own workflows, see "Second token source" below.
- **Toky** (see [`apps/toky/CONTEXT.md`](../../apps/toky/CONTEXT.md)) — developer-driven, manual, via a button in the Toky web app. Handles Pull (from Figma) only. This direction was originally planned as Phase 3 of a designer-facing Figma plugin ([ADR-0016](../../docs/adr/0016-github-action-supersedes-plugin-pull.md)); that plugin was never built, and [Toky ADR-0002](../../apps/toky/docs/adr/0002-pull-from-figma-button.md) moved this direction into Toky instead.

#### Figma Sync — Language

**Variable identity**:
The stable key used to match one token to one Figma Variable across syncs: `$extensions.com.figma.variableId` when present, falling back to name/path only for tokens that have never round-tripped through a sync. A committed `variableId` that the Figma file doesn't have is dropped for that run: the token is matched by name or recreated, and its new id is backfilled. If most committed ids are unknown, the run fails instead, since the tokens were then synced against a different file.
_Avoid_: token name (as identity — names can change; a rename is not a delete+add)

**Pull (from Code)**:
Synchronization that reads `*.tokens.json` from GitHub and writes matching Figma Variables. Origin is GitHub; destination is Figma. Performed exclusively by the Figma Sync GitHub Action (see [ADR-0016](../../docs/adr/0016-github-action-supersedes-plugin-pull.md)). When Pull creates a Figma Variable for a token that had no `variableId` yet, the new id is written back to `main` as a direct bot commit, not a PR — the one deliberate exception to "GitHub writes are always PR-mediated" in this domain (see [ADR-0017](../../docs/adr/0017-direct-commit-variableid-backfill.md)).
_Avoid_: import, download, push (a Pull moves data INTO Figma — "push to Figma," though a natural-sounding phrase, names the wrong direction in this glossary)

**Pull (from Figma)**:
Synchronization that reads Figma Variables and stages the resulting `*.tokens.json` changes as Toky working changes for review, eventually opening a GitHub pull request. Origin is Figma; destination is GitHub, always via PR review, never a direct commit to `main`. Formerly named "Push (to Code)" — renamed for consistency with how Toky itself refers to this direction (see [`apps/toky/CONTEXT.md`](../../apps/toky/CONTEXT.md)); avoid "push" for this direction, same reasoning as the entry above, just mirrored.
_Avoid_: push (to Code), export, publish, upload

**Sync baseline**:
The token state as of the last successful sync, committed to `.figma-sync-state.json` and keyed by variable identity. Used to tell a genuine conflict (both sides changed since baseline) apart from a one-sided change.
_Avoid_: snapshot, cache (it's specifically the last-agreed-state reference point for 3-way diffing, not a performance cache)

**Conflict**:
A token whose Figma value and GitHub value have both diverged from the sync baseline since the last sync — as opposed to a one-sided change, which is just a pending Pull or pending Push. On a Toky PR, a conflict is surfaced as a non-blocking PR comment, not a merge gate — see [ADR-0018](../../docs/adr/0018-non-blocking-conflict-check.md).
_Avoid_: diff, difference (a diff is any Figma/GitHub mismatch; a conflict is specifically one where the baseline shows both sides moved)

**Brand mode**:
A Figma Variable Collection mode representing one brand (Base, OrangeVacations, future brands). A brand's token override is a different mode-value on the same variable, not a separate variable.
_Avoid_: theme, variant (component variants are a distinct concept in this system)

**Figma line-height percentage**:
How a line-height token is shown in Figma: a percentage string such as `"150%"`, for a token whose value is the unitless multiplier `1.5` everywhere else. The multiplier stays the one stored value; the percentage exists only on the Figma side.
_Avoid_: scaled line-height, line-height percent token (there is no second token — it is the same token seen from Figma)

**Typography token**:
A single token that describes how a piece of text looks, with seven required parts: font family, size, weight, line height, letter spacing, text decoration and text transform. It is one token for designers and developers, even though the Figma side shows each part as its own variable.
_Avoid_: text style, font token (a font family or weight on its own is a primitive, not a typography token)

**Text part**:
One distinct piece of text inside a component (a label, a heading, a body, a description), styled by exactly one Component-layer typography token (which may alias a shared one, e.g. `Notification.Body → Text.Typo.Paragraph`) plus one separate color token. Loose per-property Component tokens without a typography token behind them do not count. Color is never a part of the typography token: it varies by state and variant, typography does not.
_Avoid_: text slot (a slot is a DOM concept), font usage

**Inline text part**:
A text part that sits inside running text (e.g. a link in a paragraph) and takes its family, size and line height from that surrounding text. It still has a full typography token, but in code only weight, letter spacing, text decoration and text transform apply; the token's family, size and line height serve only as the Figma sample.
_Avoid_: inherited text, partial typography

**Part modifier**:
A single-property Component token (e.g. `Text.Weight.Bold`) that overrides exactly one part of a text part's typography token, for a prop or state that changes only that one part (a weight prop, a selected day). A prop or state that changes two or more parts gets its own typography token instead.
_Avoid_: partial typography token, override token

#### Second token source

The sync scripts (`scripts/figma-sync`) serve more than one token source. Core is the default. A second source, today `helvetia-design/extensions` with `packages/tokens/tokens/Extensions.tokens.json`, has its own `figma-sync.yml` and `figma-conflict-check.yml`. They check out this repo, compile `packages/tokens`, and run `scripts/figma-sync` with `TOKY_CONFIG_PATH` (the source's `toky.config.json`) and `TOKENS_ROOT` (the source's checkout). The sync and the Figma conflict check in both repos only act on Toky's `toky/update-main` branch (a merged PR for the sync, an open PR for the conflict check). The variableId write-back goes to `GITHUB_REPOSITORY` at the source's `repo.ref` from its Toky config, unless `TARGET_BRANCH` is set. The source's workflow should pass `BASE_SHA`, the sha of the token repo commit it checked out (a commit of `GITHUB_REPOSITORY` on the target branch); without it, the backfill pins the branch head at backfill time.

This repo's `figma-conflict-check.yml` also runs on every PR that touches token files. It loads `Extensions.tokens.json` from extensions `main` and comments the names of extension tokens that reference a core token the PR removes or renames. It does not block the merge.

Every value the scripts need comes from the resolved Toky config (`./toky-config` below): token file, sync-state path, brands (`brandsIndexPath: null` means none), Figma collection and modes, responsive collection (`null` means none), and reference tokens. The extension source writes to its own collection "Extension Tokens" with one mode `Default`; the bootstrap creates both on the first run.

**Reference tokens**:
Tokens of another source that a token may alias but the sync never creates, updates, or deletes. For the extension source they are core's `Base.tokens.json`, resolved from the token package's `node_modules` (the pinned core version) or from `REFERENCE_TOKENS_FILE`. A reference resolves in the own tree first, then in the reference tree. An alias to a reference token uses that token's committed `variableId`. A reference that resolves in neither tree, or a reference token without a `variableId`, fails the run before any write.
_Avoid_: imported tokens, shared tokens (nothing is copied)

### Package exports

Besides the CSS, JS, and docs JSON, the package exports what a second token source builds against:

- `./tokens/base` — the raw `tokens/Base.tokens.json`, including `$extensions.com.figma.variableId`.
- `./build` — the Style Dictionary setup (transforms, formats, base CSS transforms), so a second source names and serializes tokens like core.
- `./toky-config` — the `TokyConfig` type, its JSON schema, `CORE_TOKY_CONFIG`, and `resolveTokyConfig(overrides)`. Toky and the sync scripts read instance-specific values from it.

## Key Concepts

### Responsive Tokens

A Device-layer token comes in **three fixed breakpoint variants** plus one auto-responsive,
bare-named form — the bare name _is_ the auto-switching variant:

| Form        | Example                            | Behavior                     |
| ----------- | ---------------------------------- | ---------------------------- |
| **Mobile**  | `--ds-device-text-size-xl-mobile`  | Always mobile value          |
| **Tablet**  | `--ds-device-text-size-xl-tablet`  | Always tablet value          |
| **Desktop** | `--ds-device-text-size-xl-desktop` | Always desktop value         |
| **Auto**    | `--ds-device-text-size-xl`         | Auto-switches at breakpoints |

**Always prefer the bare `--ds-device-*` name** in component code. The `-mobile`/`-tablet`/
`-desktop` variants exist only for special cases where you need to force a specific breakpoint
value.

#### How the bare Device var auto-switches

```css
:root {
  --ds-device-text-size-xl: var(--ds-font-size-28); /* mobile: 1.75rem */
}

@media (width >= 48em) {
  :root {
    --ds-device-text-size-xl: var(--ds-font-size-40); /* tablet: 2.5rem */
  }
}

@media (min-width: 1024px) {
  :root {
    --ds-device-text-size-xl: var(--ds-font-size-40); /* desktop: 2.5rem */
  }
}
```

This applies to _every_ token carrying the responsive extension, not just the three that live in
the Device layer — a Component-level responsive token (e.g. `Component.Logo.Size`) gets the same
bare-name-is-auto-switching treatment from the same build-time formatter step.

### Fluid tokens

A **fluid** Device/Component dimension (Text.Size, Space, Container gutters) scales linearly with
the viewport instead of stepping at breakpoints.

- **Shape:** `$extensions["com.helvetia.fluid"] = { min, max, step }`. `min`/`max` are token refs, `step` is `{value, unit: "px"}` (explicit, never inferred). `$value` stays `min`, so DTCG tools degrade to it.
- **Shared range:** Alias `📐 Breakpoint.FluidMin` / `FluidMax` = 360 / 1440 px. Looked up by path; no per-token range.
- **Emit:** the bare var becomes `clamp(min rem, b rem + slope·100 vw, max rem)` (rem + vw, never px, so text zoom still scales; 4 decimals). A second `@supports (width: round(1px, 1px))` block re-declares it as `round(clamp(…), step)`. The `@supports` wrapper is required: an invalid `round()` in a custom property is not dropped at parse time, so a plain fallback declaration can't work.
- **No `@media` re-declaration:** fluid tokens are excluded from the stepped tablet/desktop blocks, which would overwrite the clamp. Never override a fluid var in a `@media` block.
- **Validator** (`validate-fluid.ts`, fails the build): min/max resolve to px or rem; step > 0 px; `max ≤ 2.5 × min` (WCAG 1.4.4); `min` = responsive mobile and `max` = responsive desktop; min/max multiples of step.
- **Legacy:** `com.helvetia.responsive` and the `-mobile/-tablet/-desktop` vars stay (plain values, not clamps), as do the JS `*Mobile/*Desktop` exports and the Figma 3-mode sync, until the next major.
- **Helper:** `fluidValueToCss(min, max, range, step)` in `css-value.ts` returns `{clamp, rounded}`.

### Reduced-motion switch

An alias duration token that changes under reduced motion carries
`$extensions["com.helvetia.reducedMotion"]: "{🌐 Global.🎞️ Motion.Duration.100}"`. Both CSS formatters
(`ds/css/variables-responsive`, `ds/css/variables-brand`) append a final
`@media (prefers-reduced-motion: reduce)` block that re-points every such token to its reference, so
`base` and up become 100ms in every base, brand and override file. The block is always last; the build
throws on an unresolvable reference. See [ADR 0053](../../docs/adr/0053-reduced-motion-token-switch.md).

### Token Categories

Common categories in the Alias layer:

- **Space** (2XS–4XL, plus responsive variants) — the raw scale only; Component-layer tokens built from it are named `Padding`/`Gap`/`Margin`, see [Spacing Naming](#spacing-naming)
- **Color** (backgrounds, borders, text, with light/dark variants)
- **Border** (width, color, radius, plus a pilot set of `$type: "border"` composite tokens under `▭ Border.Composite.*` — `{color, width, style}`, each sub-value a reference to the existing `Color`/`Width`/new `Style` primitives; see `docs/plans/border-token-type-plan.md`)
- **Text** (size, color, family, weight, line-height, shadow, plus a `$type: "typography"` composite type — `{fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, textDecoration, textTransform}` — fully supported in Toky/Style Dictionary/Figma sync. `letterSpacing` is a `dimension` referencing `Alias.Text.LetterSpacing.*`; `textDecoration`/`textTransform` have their own `$type`s and reference `Alias.Text.TextDecoration.*`/`TextTransform.*`. See `docs/plans/typography-letter-spacing-text-decoration-plan.md` and [ADR-0035](../../docs/adr/0035-typography-letter-spacing-text-decoration-text-transform.md).)
- **Opacity** (hidden, half, disabled, backdrop, full)
- **Z-Index** (deep, masked, sticky, navigation, popup, modal, toast, tooltip)
- **Shadow** (box, text)
- **Breakpoint** (sm, md, lg, xl, fluid-min, fluid-max)
- **Motion** (`Duration` instant/fast/base/moderate/slow/slower as DTCG `duration`, `Easing` enter/exit/move/linear as DTCG `cubicBezier`; Global + Alias only). Durations output as `ms` (`ds/duration` transform). **Not synced to Figma** — the sync skips `duration`/`cubicBezier`/`transition` by type. See [Reduced-motion switch](#reduced-motion-switch).

### JSON Structure

Component tokens are nested under `"🧩 Component" > "<ComponentName>"`:

```json
{
  "🧩 Component": {
    "Button": {
      "Color": {
        "Primary": {
          "Base": {
            "Text": {
              "$type": "color",
              "$value": "{🔗 Alias.Color.Text.White}",
              "$description": "Text color for the primary button's default state.",
              "$extensions": { "com.figma.variableId": "..." }
            }
          }
        }
      }
    }
  }
}
```

This maps to CSS variable: `--ds-button-color-primary-base-text`

`$description` (W3C Design Tokens Format Module, [2025.10 draft](https://www.designtokens.org/tr/drafts/format/)) is optional, free text, and shared across brands — a brand's `*.tokens.json` override never sets its own. Editable via Toky's create/edit dialogs and shown (truncated) in its token table; round-trips with Figma's native variable `description` (JSON is the source of truth — see Figma Integration below).

## Token Naming Anatomy

Token names are composed of ordered segments that narrow scope:

```
--ds  -  component  -  variant  -  element  -  category  -  property  -  state
```

**Example: Button Primary Color**

```
--ds-button-primary-color-background-base
  │    │       │       │     │        │
  │    │       │       │     │        └─ state (base, hover, active, disabled) * only if we have more than base!
  │    │       │       │     └─ property (background, color, border)
  │    │       │       └─ category (color, font, space)
  │    │       └─ variant (primary, secondary, ghost)
  │    └─ component (button, input, tag)
  └─ namespace (--ds)
```

### Naming Order Exceptions

The base anatomy above is the default. Two component shapes don't fit it cleanly, so they break the order deliberately rather than forcing every token into the same eight slots.

#### Exception 1: Sub-Variants

Some components have a variant that itself splits into sub-variants (e.g. the spinner has variants `circle`/`logo`, each with its own `primary`/`inverted` sub-variant). Insert `sub-variant` right after `variant`:

```
--ds  -  component  -  variant  -  sub-variant  -  category  -  property  -  state
```

**Example: Spinner Circle Primary Color**

```
--ds-spinner-circle-primary-color-background
  │    │       │      │       │      │
  │    │       │      │       │      └─ property (background, text = color, border)
  │    │       │      │       └─ category (color, font, space)
  │    │       │      └─ sub-variant (primary, inverted)
  │    │       └─ variant (circle, logo)
  │    └─ component (spinner, input, tag)
  └─ namespace (--ds)
```

#### Exception 2: Category-First Modifiers

Some components have no `variant`/`element` structure at all — only a flat set of modifiers per category (e.g. heading only varies by `size` and `color`). In that case, drop straight from `component` to `category`, then the modifier:

```
--ds  -  component  -  category  -  sub-variant
```

**Example: Heading Color**

```
--ds-heading-color-primary
  │    │       │      │
  │    │       │      └─ sub-variant (primary, inverted)
  │    │       └─ category (color, font, space)
  │    └─ component (heading, spinner, tag)
  └─ namespace (--ds)
```

The same pattern applies to `--ds-heading-size-lg` (category `size`, sub-variant `lg`). When a modifier combines two concepts — e.g. weight and display size in `--ds-heading-bold-display1-font-family` — treat the combined string (`bold-display1`) as a single variant segment rather than splitting it further.

### Naming Rules

**Typography tokens** use `font-` prefix:

- ✅ `--ds-button-font-size` (not `--ds-button-size`)
- ✅ `--ds-button-font-weight` (not `--ds-button-weight`)

**Color order** — variant comes before category:

- ✅ `--ds-button-primary-color-text`
- ❌ `--ds-button-color-primary-text` (wrong order)

**State is required** for colors:

- ✅ `--ds-button-primary-color-background-base`
- ❌ `--ds-button-primary-color-background` (missing state)

## Notable Patterns

### Building Tokens

Rebuild compiled outputs whenever `Base.tokens.json` or a brand's
`*.tokens.json` changes:

```bash
pnpm tokens
```

This regenerates:

- `dist/css/base.tokens.css`
- `dist/css/base.override.css`
- `dist/css/<brand>.tokens.css` / `dist/css/<brand>.override.css` per brand
  (see "Theme File" below)
- `dist/scss/_tokens.scss`
- `dist/json/tokens.json`

### Theme File vs Override File

Each brand (and Base) compiles to CSS as two **fully self-sufficient**
files — every token declared with its resolved value (Base's, or the
brand's where it overrides Base), never a diff of one against the other:

- **Theme file** (`<brand>.tokens.css`, e.g. `orange-vacations.tokens.css`) — scoped to
  `:host, :root`. For an app that commits to exactly one brand at
  import/build time and never switches at runtime; it loads only this file
  and never Base's.
- **Override file** (`<brand>.override.css`, e.g. `orange-vacations.override.css`) —
  scoped to `[data-theme="<brand>"], :host([data-theme="<brand>"])` (a plain
  attribute selector, not `:root`-scoped, so it matches any element carrying
  the attribute — e.g. `<div data-theme="orange-vacations">` — not just the document
  root). For scoping a brand's tokens to one element/subtree without affecting the
  rest of the page (today: Storybook's per-story theme switcher, which
  wraps a story in `<div data-theme="orange-vacations">`). Base gets an override file
  too (`base.override.css`) so "Base" can be selected as a scoped option
  the same way a brand can, even though it has no overrides of its own.

Both files for a given brand carry the identical full token set — they
differ only in selector, not content. See
[ADR-0030](../../docs/adr/0030-full-merge-brand-token-css.md) for why this
replaced the previous diff-only brand CSS.
_Avoid_: "diff file", "override" to mean a partial/delta file (a brand's
override file is a full file, not a delta)

### Token Lookup Guide

When a developer asks "what token should I use for X?":

1. Read `Base.tokens.json` — find the token in the Alias layer (prefer Alias; fall back to Global only if needed)
2. Read `dist/css/base.tokens.css` — find the exact CSS variable and resolved value
3. Return: `Token: space-lg → CSS: var(--ds-space-lg) → 1.5rem`

## Using Tokens in Components

### In Shadow DOM (Web Components)

Web components use a four-layer CSS cascade for each token:

```scss
@include vars.local(button-color, var(--ds-button-primary-color-text-base));

// Generates:
// --_button-color: var(--button-color, var(--mod-button-color, var(--ds-button-primary-color-text-base)))
```

This allows:

1. **Private** (`--_button-color`) — computed locally
2. **Public** (`--button-color`) — consumers can override
3. **Modifier** (`--mod-button-color`) — variant classes set this
4. **Design token** (`--ds-button-...`) — system default

### In Global CSS

Outside Shadow DOM, use tokens directly:

```css
.my-card {
  background: var(--ds-alias-background-color-primary);
  padding: var(--ds-alias-space-16);
  border-radius: var(--ds-alias-radius-base);
}
```

## Key Constraints

- **Alias tokens are primary** — Don't encourage direct Global reference
- **GitHub is the sole source of truth** — Design decisions flow from `*.tokens.json` → Figma Variables → components. Figma is a synchronized mirror, not an origin.
- **Figma changes are proposals** — A designer editing a Figma Variable does not change the token. It becomes a token change only once pushed through a pull request and merged.
- **Naming is immutable** — Renaming a token is a breaking change for consumers

## Architectural Decisions

Decisions specific to this package (Figma Variable identity, brand modes, sync baseline, Git Data API writes) live alongside every other package's in the repo-wide ADR log at [`docs/adr/`](../../docs/adr/), tagged `Package: packages/tokens`:

- [ADR-0011](../../docs/adr/0011-figma-variable-identity-key.md) — Figma Variable identity is `variableId`, not name/path
- [ADR-0012](../../docs/adr/0012-brand-modes-not-collections.md) — Brands map to Figma modes, not separate collections
- [ADR-0013](../../docs/adr/0013-native-variable-aliasing.md) — Token references become native Figma variable aliases
- [ADR-0014](../../docs/adr/0014-git-data-api-atomic-commits.md) — GitHub writes use the Git Data API for atomic commits
- [ADR-0015](../../docs/adr/0015-git-committed-sync-baseline.md) — Sync baseline is a git-committed file
- [ADR-0016](../../docs/adr/0016-github-action-supersedes-plugin-pull.md) — A GitHub Action, not the plugin, owns Pull (from Code)
- [ADR-0017](../../docs/adr/0017-direct-commit-variableid-backfill.md) — VariableId backfill is a direct commit, not a PR (the ADR names `next`; the workflow now targets `main`)
- [ADR-0018](../../docs/adr/0018-non-blocking-conflict-check.md) — Conflict check comments, it doesn't block the merge (the ADR names `toky/update-next`; the workflow now targets `toky/update-main`)
- [ADR-0019](../../docs/adr/0019-pull-auto-deletes-figma-variables.md) — Pull deletes the Figma Variable when a token is removed
- [ADR-0020](../../docs/adr/0020-figma-sync-action-standalone-script.md) — The Figma Sync Action's code stays standalone, not shared with apps/toky
- [ADR-0034](../../docs/adr/0034-figma-variable-type-change-recreates-variable.md) — A changed Figma variable type deletes and recreates the variable
- [ADR-0035](../../docs/adr/0035-typography-letter-spacing-text-decoration-text-transform.md) — Typography gains letter-spacing, text-decoration and text-transform
- [ADR-0030](../../docs/adr/0030-full-merge-brand-token-css.md) — Brand token CSS is fully merged, split into a theme file (`:host, :root`) and an override file (`[data-theme]`)

## Related Contexts

See [CONTEXT-MAP.md](../../CONTEXT-MAP.md) for:

- [[packages/core|packages/core/CONTEXT.md]] — Component consumption of tokens
- [[packages/styles|packages/styles/CONTEXT.md]] — Utility class generation from tokens
- [[root|CONTEXT.md]] — Repository-level concepts
