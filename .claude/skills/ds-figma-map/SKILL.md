---
name: ds-figma-map
description: Create or update a component family's <name>.figma.md mapping file, which every other Figma skill reads. Use as the first Figma step for a component, or when its props, tokens or anatomy changed.
---

# ds-figma-map

Own the mapping file — `<name>.figma.md`, one per family member, sitting next to each `.tsx`.

This file is the **contract between code and Figma**. Nothing else records which Figma variable
a CSS var resolves to, which component key a nested child has, or which measured values the
human agreed to show. Build it first; every other Figma skill reads it.

Format: [`examples/mapping-file-format.md`](../ds-figma-build/examples/mapping-file-format.md).
Full field semantics: [`PHASE-1-ANALYZE.md`](../ds-figma-build/PHASE-1-ANALYZE.md) — grep it
for the field you are filling; don't read it whole. Most of its analysis is already in the
Figma plan.

**Isolated run:** dispatched by `ds-figma` (`figma default`), this skill has no human to ask.
Every stop below follows `ds-figma-build/SKILL.md` → "Isolated run".

## Input

- The plan from `ds-figma-plan` — props, anatomy, variant axes, the
  token table
- The run's dev server (`pnpm start:test`, port 4000, `DS_PORT` overrides) for the measurement step

## Resolve the family

One mapping file per family member — the owner and every sub-component
([`conventions/families.md`](../ds-figma-build/conventions/families.md)). The sub-component's
file carries `owner:` pointing at the owner's; the owner's frame is where everything is built.

## Resolve tokens

Resolve every token to a Figma variable **id**, once for the whole run.

**Locally. No Figma call.** Every token this repo has already pushed carries its real Figma
variable id in `packages/tokens/tokens/Base.tokens.json` under
`$extensions["com.figma.variableId"]` — written back by `scripts/figma-sync`
(`docs/adr/0017-direct-commit-variableid-backfill.md`).

**One call for every variable of the family**: the script takes the `Base.tokens.json` path and
any number of `--var` arguments, and prints one JSON object keyed by var (`null` = no token).

```bash
node scripts/figma-sync/lib/css-token-lookup.mjs packages/tokens/tokens/Base.tokens.json \
  $(find packages/core/src/components/<category>/<family> -name '*.scss' -not -path '*/test/*' \
    -exec grep -ohE -- '--ds-[a-z0-9-]*[a-z0-9]' {} + | sort -u | sed 's/^/--var /')
```

A name built by SCSS interpolation (`--ds-button-color-#{$color}-…`) comes out cut short and
`null`: expand it to the real names and add them as `--var`s to the same call. Write every result
into `<name>.figma.md`'s `tokens:` right away. `ds-figma-plan` resolved the same vars before the
tokens and figma variables steps, which may have changed ids, so this call is the one recorded;
PHASE-1 and the build take the ids from the mapping file and look up only what is missing there.

Do **not** enumerate Figma's `Design Tokens` collections through `use_figma` to answer "does a
variable exist for this CSS var". It is 1,900+ variables: slow, context-hungry, and a large read
risks truncating into a wrong answer. The repo's own JSON already holds it.

Record the **id**, not just the token name — that is what a binding needs. Note responsive
bindings under `device:`.

A CSS var with no variable id — or a responsive token with no `device` id — is a **hard stop**:
a `ds-tokens-manage` handoff (`ds-figma-tokens-sync`), never a guess and never a hardcoded fallback.

**Then check the library, before measuring anything.** The ids above belong to the variable
source file; this file sees library copies with different ids. Search DS - Foundation
(`search_design_system`) by exact variable name — for a responsive token, `…/Device` — and record
each variable's **library key** next to its id (`tokens:` → `libraryKey`, `variableId`). Search only the names you need, never the whole
collection. Other libraries carry the same names: accept a hit only if its `variableSetKey` is
in `figma.config.json` → `foundationVariableCollections`. Batch where the results allow it: when
one search returns several of the names you need (e.g. a shared path prefix), take every exact
match from that result and search again only for the names it did not return. Never accept a
name that is not an exact match. A variable in `Base.tokens.json` but not in the library is synced but unpublished:
stop and ask the human to publish DS - Foundation (main menu → Libraries → Publish) and accept the
update in this file (Assets → Libraries → Update). The Figma API cannot publish. Recheck after they
confirm. An isolated run has no safe default here: end the dispatch and return the unpublished
names. Stopping here costs nothing; stopping after the dev-server measurements wastes them.

**Updating an existing mapping file:** keep a recorded `libraryKey` only while its `variableId`
still equals the current id from `css-token-lookup.mjs`. A different id means the token sync
recreated the variable — search for the key again and record both anew.

## Record the structure

From the plan, write into the file:

- `props:` — every public prop, typed, with its default; mark consumer-authored text (string
  props, text-only slots) separately from generated text
- `anatomy:` — the lettered `@part` list, each cross-checked against a real `part="..."` in
  `render()`. A mismatch is resolved with the human, not silently dropped. Omit the key
  entirely if there are no `@part` tags.
- states from `.host.scss`
- `nested:` — each nested DS component's own Figma component key, read from its
  `<child>.figma.md`. Missing ⇒ hard stop; that family is built first.
- `slots:` — one per `@slot` that takes sub-component instances
- `propertyOrder:` — per set, every non-variant property name (text, boolean, instance swap,
  slot) in render order, each `show <name>` directly before its property
  (`ds-figma-build` → `PHASE-2-PROPOSE.md` → "Naming"). The build creates properties in this
  order and the review asks the human to confirm the panel against it.
- `variations:` — per covered set, each entry's visual-test snapshot case or `missing`

## Measure and triage

The dev server is the playbook's (`pnpm start:test`, port 4000, `DS_PORT` overrides): never start or stop it; none
running → `BLOCKED`. Measure the **rendered** component — computed styles and box model — so
derived and inherited values are exact. Read the SCSS only to decide _why_ a value exists, which
assigns its group.

Classify every value per
[`conventions/measurements.md`](../ds-figma-build/conventions/measurements.md) and apply each
group's default proposal. **Only the rows the convention marks "ask" go to the human.** Then
stop and get the triage confirmed, and record it under `measurements:` — value, group, token,
proposal. This is the only measurement of the run: PHASE-1, the build and `ds-figma-docs` read
`measurements:` and never measure again. An isolated run records the default proposal for each
"ask" row and lists the row under `## Open questions` in the hand-back.

A measured value that disagrees with its token is decided with the human, not averaged away.

`ds-figma-docs` later _renders_ this triage. It does not re-derive it.

## Completeness checklist

Before handing off, every one of these or a recorded hard stop:

- every public prop extracted and typed; every parent-set prop carries `drivenBy`
- every `@part` matches a real `part="..."`
- every CSS var resolved to a real variable id — none guessed, none defaulted
- responsive bindings recorded under `device:`
- every measured value grouped, proposed, and confirmed
- every nested component key present
- `propertyOrder:` lists every non-variant property of every set

## Deliver

- One `<name>.figma.md` per family member, unstaged
- The hard stops, routed: missing tokens → `ds-tokens-manage`, missing nested keys → build that
  family first, `@part` mismatches → build step
- Confirm the checklist has no unresolved gaps, then hand to `ds-figma-build`

`sets:` and the component keys are filled in later by `ds-figma-build` — leave them
empty here. In an update run they are already filled: keep `sets:`, every key and node id, and
every row the plan does not name, exactly as they are.
