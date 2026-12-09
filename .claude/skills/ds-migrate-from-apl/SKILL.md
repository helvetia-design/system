---
name: ds-migrate-from-apl
description: Migrate a component from the legacy Angular/Angular-Material pattern library (APL) into the design system — decide the target repo and package, translate its API to slots, parts and tokens, and write the brief. Use when asked to migrate, port or re-implement an APL component (ux-ng-*), or to plan one.
---

# ds-migrate-from-apl

Turn one legacy `ux-ng-*` Angular component into a design system component, or — before any code —
into the brief that says what it will become.

The legacy library is referred to here as **APL**: an Angular library built on Angular Material,
whose components are slot-based and heavily configured by the applications that use them. It is not
part of this repository. Where it lives and which of its components have already been migrated is
declared per repo in `ds-context.json` under `apl` (see below); without that block, ask for the
checkout path rather than guessing.

This skill decides and documents. Building is `ds-implement-component`; the API gaps against
Angular Material are `ds-material-gap`; the brief format is `ds-plan-component`'s. Use them —
do not restate their work here.

## Inputs

- The APL component (`ux-ng-context-header`), and which of its variants is in scope. A variant
  whose dependencies do not exist in the design system yet is **out** of scope, not a blocker.
- Optional: screenshots of the component as the consuming applications see it today.

Check [REFERENCE.md](REFERENCE.md) first. If the Angular Material component underneath has **no
APL wrapper at all** (APL never built one), there is no source to migrate — this is not a
migration. Say so, name the Material component, and hand off to `ds-plan-component` (parity
target: Angular Material's own API, not APL) and `ds-material-gap`. Do not start step 1.

## 1. Read the source

```bash
node -e "console.log(require('./.claude/skills/_shared/ds-context').loadDsContext(process.cwd()).apl)"
```

That prints `sourceRoot`, `theme`, `targets`, `defaultTarget`, `integrationApp` and the `migrated`
map — declared in the **extensions repo's** `ds-context.json`. Running this from this repo (or any
repo without that block) prints `undefined`; that is expected, not a broken checkout. If step 2
below lands the component here anyway, ask for the APL checkout path directly rather than trusting
`sourceRoot` — it is a relative path that only resolves from the extensions repo's own working
directory.

Then read, under `<sourceRoot>/<component>/`:

- every `*.component.ts` — the family of tags, their `@Input`s, `@Output`s and `ng-content` slots
- every `*.component.html` — which child tags are projected where, and what the component styles
  about its own children
- every `*.scss` — and distinguish the **theme** values (`theme` in `ds-context.json`) from the
  library's base SCSS. Base values are legacy. Do not reproduce them.
- the library's demo or showcase app, which is where the real-world usage lives

Write down each distinct usage you find, verbatim. A component used three different ways in the
demo app has three shapes its design system successor must accept.

## 2. Decide where it lands

A migrated component lands where its audience is:

| The component is                                      | Target                             |
| ----------------------------------------------------- | ---------------------------------- |
| Visual, no business logic, used across market units   | this repository (public core)      |
| An application pattern, or carries app/business logic | the extensions repo, `app` package |
| A website or content pattern                          | the extensions repo, `cms` package |
| Tied to one CMS's templating                          | the extensions repo, `aem` package |

When it is borderline, prefer the extensions: moving a component out of the extensions into core
later is a release and an import change, while taking one back out of a public core is not.

If the decision is "not this repo", stop after the brief. Say which repo and package, and that the
work continues there.

## 3. Translate the API

The migrated component is design-system-native. **No compatibility shim** — not the legacy tag
names, not its `@Input` names, not a wrapper that accepts both.

| APL                                               | Becomes                                                        |
| ------------------------------------------------- | -------------------------------------------------------------- |
| A family of tags (`<x>`, `<x-title>`, `<x-data>`) | One tag with named slots                                       |
| `ng-content` / a projected child                  | A `<slot>`                                                     |
| An `@Input` holding text or markup                | A slot — in the extensions always; in core, judge per property |
| An `@Input` that is a mode, flag or measure       | A `@Prop()`                                                    |
| An `@Input` that is pure styling (`maxWidth`)     | A `part` or a `--mod-*` custom property. Never a prop          |
| An `@Output`                                      | A `@Event()`, named by the design system's convention          |
| A hard-coded pixel value                          | The token whose value matches. No token → state the deviation  |
| Styling the component applies to its own children | Gone. A slotted element keeps its own shadow root              |

That last row is the one that surprises people. `::slotted()` reaches the slotted element, never
inside it, so behaviour APL implemented on its children (hiding a button's label below a
breakpoint, for instance) becomes a documented rule for the consumer's own stylesheet, written
against the slotted component's `part`s.

For the Angular Material components APL composes — the snackbar, menu, dialog, slide toggle — see
[REFERENCE.md](REFERENCE.md) for the design system equivalent and what differs. Where there is no
equivalent, the variant that needs it is out of scope: say so, and say what it waits on.

## 4. Write the brief

`docs/plans/components/<name>-brief.md`, in `ds-plan-component`'s format, plus three sections this
migration needs:

- **Source** — the APL path, the tags read, and each distinct usage found, verbatim
- **Scope** — the variants being migrated, and for each one left out, the design system component
  it waits on
- **Deviations** — every place the result differs from APL on purpose: a value with no matching
  token, a behaviour handed to the consumer, an API that is not a translation. One line each, with
  the reason

Then reply with the target package, the tag name, the slots and props, the out-of-scope variants
and the brief path. Nothing else is built in this skill.

## 5. Hand over

Building the component is `ds-implement-component` in the target repo. Two extras belong to a
migration and are easy to forget:

- A **consumer harness**, not only a fixture: the migration is only proven when an application in
  the target framework — `integrationApp` in `ds-context.json` — renders the generated binding and
  its event reaches the app's own handler. That is what makes the first migration into a package a
  vertical slice rather than a component.
- The **`migrated` map** in `ds-context.json`: add the component, its tag, its target, the variants
  shipped and what the rest waits on. The next migration reads it.

## Done when

- Every APL tag, `@Input`, `@Output` and `ng-content` of the component is accounted for — translated,
  or listed as out of scope with the reason
- The target repo and package is named, with the reason
- The brief lists each distinct real-world usage, and the API accepts all of them
- Every value is token-backed or listed under Deviations
- No compatibility shim is proposed anywhere
