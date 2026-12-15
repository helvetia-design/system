---
name: ds-tokens-audit
description: Audit a component family's SCSS/TSX for token problems — wrong layer, borrowed or missing tokens, hardcoded literals. Report only. Use when reviewing tokens or before a Figma sync.
---

# ds-tokens-audit

Find what is wrong with a component family's tokens. Report it. Change nothing.

Fixes belong to `ds-tokens-manage` (token definitions) and the build step (structural
SCSS). This skill never edits `Base.tokens.json` or any component file.

## Review mode

As a `review: tokens` step (the read-only `reviewer`) this skill runs as written: it writes
only under `docs/plans/components/` (the report and the scan JSON), never builds, never runs a
command that changes the working tree. Findings go to the file the dispatch names; default
`docs/plans/components/<family>.token-check.md`.

## Prerequisites

`packages/tokens/dist/css/base.tokens.css` must exist and be current — `scan.js` checks token
existence against the compiled CSS, not the JSON source. The audit never builds. If the file is
missing, or older than `packages/tokens/tokens/Base.tokens.json`, report `BLOCKED` and name
`pnpm tokens` as the main session's job.

## Phase 1: Scan

```bash
node .claude/skills/ds-tokens-audit/scan.js <family> --summary --out docs/plans/components/<family>.token-scan.json
```

A sub-component name resolves up to its family. The summary holds the counts, flagged usages,
naming findings, the Figma checklist rows and the hardcoded declarations; the full JSON (every
usage) goes to `--out`. Read a slice of it only when a finding needs the detail. Output
fields: [REFERENCE.md](REFERENCE.md) → Inputs.

The script is mechanical. It answers _which tokens are used and what layer each belongs to_ —
it does not judge whether a token is the right one. That judgment is yours.

## Phase 2: Read the source

The scan cannot see everything. Read the family's `.scss` and `.tsx` yourself to catch:

- Tokens applied through a mixin (`form.mixin.scss`, `input.mixin.scss`) that never appear in
  the family's own files — `referencedInFamilySource: false` does **not** mean unused.
- States living in the value position rather than a selector (the `disabled`/`loading`
  limitation: [REFERENCE.md](REFERENCE.md) → Figma Property Checklist, "Known limitation").
- Visual values with no `var()` at all, which the checklist cannot probe for.

## Suppression marker

A deliberate hardcoded value is marked in source, on or directly above the declaration:

```scss
// ds-token-check: intentional — animation endpoint, not a themeable opacity
```

**Honor it — never re-flag a marked line.** The marker keeps the old skill's name on purpose:
it is spelled this way in live component source (`radio.mixin.scss`,
`datepicker.host.scss`, `segment.mixin.scss`, …) and renaming it would churn component files
for nothing. `scan.js` does not parse it; you do.

## Phase 3: Classify findings

Each finding is one of:

| Kind          | Meaning                                                                                |
| ------------- | -------------------------------------------------------------------------------------- |
| **GAP**       | A value renders with no Component token behind it, or a referenced token doesn't exist |
| **VIOLATION** | A raw Global / Alias / Device token used where a Component token belongs               |
| **REVIEW**    | Borrows another component's tokens — couples two components that should move apart     |
| **NAMING**    | Breaks the anatomy convention, or a likely typo in a state word                        |

The full rules for each: [REFERENCE.md](REFERENCE.md) → Rules (and Figma Property Checklist
for the checklist rows). Do not restate them here.

**Split findings by visual impact — visual (breaking) first, then non-visual.** Whoever fixes
this needs to know what changes rendering before they need to know what's untidy.

## Phase 4: Write the report

Check it against [REFERENCE.md](REFERENCE.md) → Validation, then write
`docs/plans/components/<family>.token-check.md` with the structure in
[REFERENCE.md](REFERENCE.md) → Output ([example-report.md](example-report.md) shows a full one).
Every finding carries `file:line`, the current value, and the Component token that should exist
in its place — so `ds-tokens-manage` can act on the report without re-deriving it. Reply with
the report's path and the finding counts, not the findings.

## Done when

The report exists, every finding is backed by a line you read, and a later session could fix
all of it from the report alone without re-running the scan.
