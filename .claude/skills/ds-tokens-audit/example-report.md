# Token Check — tabs family

Scanned: tabs/, tab/, tab-panel/ · Component-layer keys checked: Tabs, TabPanel

## Table of contents

### Visual changes (breaking)

| #   | Severity | Location          | Issue                                   |
| --- | -------- | ----------------- | --------------------------------------- |
| 1   | GAP      | tabs.host.scss:61 | Reference to a token that doesn't exist |

### Non-visual changes

| #   | Severity  | Location           | Issue                                    |
| --- | --------- | ------------------ | ---------------------------------------- |
| 2   | VIOLATION | tab.host.scss:19   | Raw Global dimension used for min-height |
| 3   | VIOLATION | tab.host.scss:20   | Raw Alias gap token used directly        |
| 4   | REVIEW    | tabs.host.scss:55  | Borrows ds-button's text-color token     |
| 5   | GAP       | tabs.host.scss:124 | Hardcoded hover background color         |
| 6   | NAMING    | Base.tokens.json   | "Unselected" flagged as a typo           |

Impact counts: 1 VISUAL · 5 NON-VISUAL
Severity counts: 2 VIOLATION · 1 REVIEW · 2 GAP · 1 NAMING

## Figma Property Checklist

Variant dimensions: `color` (13 options) · `size` (sm, lg) — from `tab.tsx` `@Prop()`.

| Category   | Crossed by    | Status                                                                        |
| ---------- | ------------- | ----------------------------------------------------------------------------- |
| Border     | color × state | ✅ all 39 cells resolved                                                      |
| Background | color × state | ⚠️ 1 missing — see finding #5                                                 |
| Radius     | size          | ✅ all 2 cells resolved                                                       |
| Typography | size          | ✅ all 14 cells resolved (7 parts × 2 sizes)                                  |
| Text-Color | color × state | ✅ all 39 cells resolved                                                      |
| Opacity    | —             | N/A — tab has no opacity-based state, disabled uses dedicated color tokens    |
| Padding    | size          | ✅ all 2 cells resolved                                                       |
| Gap        | size          | ✅ all 2 cells resolved                                                       |
| Margin     | —             | N/A — tab sets no margin; layout is owned by the parent `tabs` flex container |

`disabled`/`loading` check: tab's disabled styling uses a shared, uncrossed
`--ds-tab-color-disabled-*` namespace (not crossed per-color) — confirmed by hand, not
by the generator (see "Known limitation" in REFERENCE.md).

## Findings — Visual changes (breaking)

### 1. GAP — Reference to a token that doesn't exist

**Impact:** VISUAL — the property currently falls back to its initial value, and the fix
makes `--ds-badge-size-sm-height` (1.25rem) apply.
**Where:** `tabs.host.scss:61`
**Current:** `var(--ds-badge-size-sm)`

This token isn't in the compiled CSS — likely a typo or a token that was renamed/removed
without updating this call site. Closest real token: `--ds-badge-size-sm-height`.

**Fix:** this is a code bug, not a design gap — update the reference to
`--ds-badge-size-sm-height` (confirm that's the intended value first).

## Findings — Non-visual changes

### 2. VIOLATION — Raw Global dimension used for min-height

**Impact:** NON-VISUAL — the new Alias resolves to the same `size-40`.
**Where:** `tab.host.scss:19`
**Current:** `min-height: var(--ds-global-dimension-size-40);`

This reaches straight into the Global layer. `ds-tab` doesn't own a token for its
min-height, so the component has no single place to override or theme this value, and
nothing here is Figma-bindable.

No existing Alias token matches `size-40` closely enough to reuse.

**Fix:** create `--ds-tab-min-height`, resolving to a new Alias token (propose one —
don't resolve a new Component token straight to Global). Swap line 19 to
`var(--ds-tab-min-height)`.

### 3. VIOLATION — Raw Alias gap token used directly

**Impact:** NON-VISUAL — same Alias, new Component name in front.
**Where:** `tab.host.scss:20`
**Current:** `gap: var(--ds-alias-space-gap-xs);`

Alias tokens are resolution targets, not something a component references directly —
`ds-tab` needs its own token name in front of this value.

**Fix:** create `--ds-tab-gap`, keep it resolving to `--ds-alias-space-gap-xs` (the
existing value is fine, it just needs a Component-layer name in front of it). Swap
line 20 to `var(--ds-tab-gap)`.

### 4. REVIEW — Borrows ds-button's text-color token

**Impact:** NON-VISUAL — a replacement token would resolve to the same value.
**Where:** `tabs.host.scss:55`
**Current:** `color: var(--ds-button-color-tertiary-base-text);`

`tabs` is reaching into a real token owned by `ds-button`. This isn't necessarily wrong
— reusing another component's scale is sometimes deliberate — but it's worth a human
decision rather than a silent pass.

**Fix:** confirm with the component owner whether this reuse is intentional. If yes,
leave as-is (optionally add a comment noting it's deliberate). If no, create
`--ds-tabs-scroll-btn-color-text` instead.

### 5. GAP — Hardcoded hover background color

**Impact:** NON-VISUAL — the new Alias carries the exact same `rgba(255, 255, 255, 0.12)`.
**Where:** `tabs.host.scss:124`
**Current:** `background: rgba(255, 255, 255, 0.12);`

A literal color value with no token behind it at all — this is a hard blocker for
`ds-figma-build`, which needs a resolved token to bind to.

**Fix:** create `--ds-tabs-scroll-btn-color-hover-background`. No exact Alias match
found for this translucent white — propose a new Alias token rather than defaulting to
Global.

### 6. NAMING — "Unselected" flagged as a typo

**Impact:** NON-VISUAL — a rename only.
**Where:** `Base.tokens.json`, key `--ds-tabs-indicator-default-unselected`

The naming-anatomy rule's sibling-majority heuristic read `Unselected` as a misspelling
of the sibling token `Selected`. This is a known limitation of that rule — legitimate
antonym pairs like `Selected`/`Unselected` trigger it.

**Fix:** none — verify this is in fact the known false-positive (sibling `…-selected`
token exists) before touching anything. Do not rename based on this finding alone.

No files other than this report were modified.
