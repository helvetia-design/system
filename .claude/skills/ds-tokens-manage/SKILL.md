---
name: ds-tokens-manage
description: Create, modify or deprecate tokens in Base.tokens.json — layer, naming, references, breaking-change path — and verify they reach the generated Base and brand CSS. Use when a token is missing, an audit finding needs fixing, or a token retires.
---

# ds-tokens-manage

Author tokens in `packages/tokens/tokens/Base.tokens.json` — the single source of truth.

**This is the only skill that writes token definitions.** Components reference tokens; they
never create them. `packages/tokens/dist/` is generated — never edit it.

## Input

Either a missing-token request from the build step (unresolved `var(--ds-*)` with its
value and usage), or a `docs/plans/components/<family>.token-check.md` report from
`ds-tokens-audit`.

## Phase 1: Check it doesn't already exist

Before defining anything, search `Base.tokens.json` and the compiled
`dist/css/base.tokens.css` for a token that already covers the need.

A duplicate is as bad as a borrow. If an existing token fits, the fix is to point the
component at it — no new token.

## Phase 2: Choose the layer

`Global → Alias → Device → Component`. Each layer references only layers to its **left**;
never to its right, never backwards (see `packages/tokens/CONTEXT.md`).

| Layer          | Use when                                                       |
| -------------- | -------------------------------------------------------------- |
| `🌐 Global`    | A raw value from Figma. Rarely authored by hand.               |
| `🔗 Alias`     | A meaningful, non-responsive abstraction.                      |
| `📱 Device`    | **Any value that must change by breakpoint.**                  |
| `🧩 Component` | A per-component override — what a component's code references. |

**The Device rule is absolute:** a token carrying
`$extensions.com.helvetia.responsive` belongs in Device, never Alias. The test is the
extension, not the list of what's there today.

A component-facing token goes in Component and resolves to Alias or Device — not to a raw
Global value unless nothing else fits.

## Phase 3: Name it

Canonical anatomy (`packages/tokens/CONTEXT.md` → "Token Naming Anatomy"):

```
component - variant - element - category - property - state
```

- PascalCase segments in JSON; the CSS variable is the kebab-case projection.
- State words come from a closed set: `Base`, `Hover`, `Active`, `Disabled`, `Focus`,
  `Selected`, `Highlight` (option marked by mouse or keyboard, as in the select list). Anything else in a state group is a typo.
- No abbreviations — `Background`, not `Bg`.
- Typography goes in a composite `Typo` token, not standalone leaves.

`naming-rules.js` in `ds-tokens-audit` enforces exactly these. After authoring, check the key you
touched with it rather than by eye (`<kebab>` and `<Key>` are the component, e.g. `button` /
`Button`); an empty list passes:

```bash
node -e "const {checkNamingForKey}=require('./.claude/skills/ds-tokens-audit/naming-rules');const c=require('./packages/tokens/tokens/Base.tokens.json')['🧩 Component'];console.log(checkNamingForKey('<kebab>',c['<Key>']).filter(v=>v.currentCssVar==='--ds-<token-name>'))"
```

The full audit is the playbook's `review: tokens` step, not this skill's.

**You own the name.** When the engineer proposed one, correct it to the convention and tell
them what you changed so their SCSS reference can follow.

## Phase 4: Define

Add the token with its `$type` and `$value`. Match the shape of its siblings exactly —
colors carry `colorSpace`/`components`/`alpha`/`hex`, not a bare hex string.

- `$description` is optional, free text, and **shared across brands** — a brand override file
  never sets its own.
- Leave `$extensions.com.figma.variableId` absent on a new token; it is populated by the first
  Figma sync. JSON is the source of truth; Figma is a projection of it.

## Phase 5: Modify or deprecate

**Changing a value** is a visual change. Say so: a visual change is CI's to report; check the
look in a browser on the dev server.

**Renaming or removing a token is a breaking change** for any consumer overriding it — treat
it exactly like a public API change:

1. Add the replacement first.
2. Point every internal reference at it (`grep` the whole repo, including mixins and brand
   files — a brand override keyed to the old name silently stops applying).
3. Mark the old one deprecated in its `$description` and leave it resolving to the new one.
4. Remove it only in a later, explicitly breaking release.

Never delete a token in the same change that introduces its replacement.

## Phase 6: Build and verify

Run "Verify" below. A definition that isn't in the generated CSS doesn't exist yet.

## Deliver

Report tokens added, renamed or deprecated; which are visual changes; any name you corrected
from a request; and, for a standalone token change only, the changeset (`ds-github-changeset`) — patch
for a non-visual fix, minor for new tokens, major for a removal. Inside a playbook run write
none; the run's ship step covers it.

## Verify

Run after every token change, and on its own when a `var()` resolves to nothing.

Prove a token change is real. A definition in `Base.tokens.json` that never reaches the
generated CSS does not exist as far as any component is concerned.

**Never report a token as shipped without the generated-CSS line that proves it.**

### Phase 1: Check references before building

In `Base.tokens.json` and each brand file:

- Every `{reference}` resolves to a token that exists.
- No layer violation — a token references only layers to its **left**
  (`Global → Alias → Device → Component`). An Alias pointing at a Component token is
  backwards and will build fine while being architecturally wrong.
- Every token carrying `$extensions.com.helvetia.responsive` sits in Device.
- Colors carry the full value shape (`colorSpace`, `components`, `alpha`, `hex`), not a bare
  string.

### Phase 2: Build

```bash
pnpm tokens
```

Style Dictionary compiles `tsc` then runs `dist/out-tsc`. An unresolved reference usually
fails the build — but a _silently dropped_ token often does not, which is why Phase 3 exists.

Typography has its own guard (`src/validate-typography.ts`); a typography failure is a real
defect, not a nuisance.

### Phase 3: Verify the output

Grep the generated CSS for each token you expect — do not assume the build emitted it:

```bash
grep -n -- '--ds-<token-name>' packages/tokens/dist/css/base.tokens.css
```

Check **all four outputs per brand**, because a brand that fails to merge still produces a
valid-looking Base file:

| File                   | Scope                    |
| ---------------------- | ------------------------ |
| `base.tokens.css`      | `:host, :root`           |
| `base.override.css`    | `[data-theme="base"]`    |
| `<brand>.tokens.css`   | `:host, :root`           |
| `<brand>.override.css` | `[data-theme="<brand>"]` |

Both files for a brand carry the **identical full token set** — they are self-sufficient, not
diffs (ADR-0030). A token present in `base.tokens.css` but missing from
`orange-vacations.tokens.css` is a merge failure, not an expected difference.

Confirm too that a removed token is **gone from every output**, and that a renamed one no
longer appears under its old name anywhere.

### Phase 4: Check the consumers

- `grep -rn 'var(--ds-<old-name>' packages/` — no component still references a renamed or
  removed token.
- No component references a token that exists in a brand file but not in Base.
- A visual change is CI's to report; check the look in a browser on the dev server. **Never
  accept a new snapshot** — re-baselining is `ds-test-screenshots`, user-invoked.

### Report

- Commands run, with output
- Tokens verified present, per output file
- Build result, including typography validation
- Unresolved references, missing variables, or brand/Base mismatches
- Visual changes, with the components affected and what you saw in the browser
- What was not verified, and why
