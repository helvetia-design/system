---
name: ds-component-lint
description: Lint and fix DS components for style-guide compliance — prop validation, divider comments, lifecycle hooks. Use when building, reviewing or asked to lint a component.
---

# Lint Component

Checks Helvetia Design System components against the STYLE_GUIDE and fixes the mechanical
subset. Two phases: **Check** (report violations) and **Fix** (`--fix`).

## Review mode

Loaded by the read-only `reviewer` (playbook `review: lint`): never pass `--fix`. Run the check,
report only, and write the findings to the file the dispatch names.

## Quick Start

Check a component for violations:

```bash
node .claude/skills/ds-component-lint/index.js button
```

Output: Human-readable report of violations (to terminal and Claude context).

Fix the auto-correctable subset:

```bash
node .claude/skills/ds-component-lint/index.js button --fix
```

Output: the violations, then "Applied Fixes" (written to files) and "Not applied, fix by hand".

The name is a component folder (`button`, `tabs`) or a sub-component folder inside a family
(`tab`, `button-group`). A family name lints every `.tsx` in the family; a sub-component name
lints only its own folder.

## What Gets Checked

**Design tokens are NOT checked here** — use the `ds-tokens-audit` skill, which owns token
layering, naming anatomy and Figma-readiness. This skill had its own token check; it
misclassified every real component token (`--ds-button-*`) as a global and was removed.

**Documentation**

- Every `@Prop` has a JSDoc comment immediately before it
- Every `@Event` has a JSDoc comment immediately before it
- Every `@Method` has a JSDoc comment immediately before it
- Every `@slot` is documented in the component-level JSDoc with a description
- Every `@part` is documented in the component-level JSDoc with a description

**Divider Comments**

- A divider exists for every section with content: PUBLIC PROPERTY API, PUBLIC LISTENERS,
  PUBLIC METHODS, EVENT HANDLERS, PRIVATE METHODS, RENDER (LIFECYCLE is not required)
- Format: JSDoc divider with about 53 Unicode dashes (40–60 pass)
- The order (PUBLIC PROPERTY API → LIFECYCLE → PUBLIC LISTENERS → PUBLIC METHODS → EVENT
  HANDLERS → PRIVATE METHODS → RENDER) is STYLE_GUIDE "Section Dividers"; the script does not
  check it, so read it

**Inverted surface** (SCSS, ADR 0056)

- No bare `.is-inverted` selector: an inverted look goes through `surface.host-inverted` /
  `surface.inverted`, so it also switches inside a dark surface. `:not(.is-inverted)` is fine;
  `// ds-surface: explicit-only — <reason>` on or above the line opts out (STYLE_GUIDE "Inverted look").

**Prop Validation**

- Every `@Prop()` has a matching validation decorator (`@Type` / `@OneOf`)
- Validator type matches prop type (string → `@Type('string')`, enum → `@OneOf(CONST_ARRAY)`)
- Optional `@OneOf` enum props use `undefined` (optional `?:`), never `= ''` as the "not set" sentinel (STYLE_GUIDE.md "Props")

**Type Matching Rules**

- Primitive props → `@Type('string'|'number'|'boolean')`
- Enum props → `@OneOf(CONST_ARRAY)` via `.interfaces.ts`
- Complex types (union, object) → Flagged as unable to validate; manual review required
- Required props → add `@Required()` above the `@Type`/`@OneOf` check

## Workflow

### Phase 1: Check (Report)

```bash
node .claude/skills/ds-component-lint/index.js button
```

Scans the component and its sub-components (`button` scans `button/button.tsx` and
`button/button-group/button-group.tsx`), plus their SCSS for the inverted-surface rule:

```
⚠ packages/core/src/components/actions/button/button.tsx
  ✗ Missing validation decorator (@Type/@OneOf) on prop "hintColor"
  ✗ Missing divider comment for PUBLIC METHODS

✓ packages/core/src/components/actions/button/button-group/button-group.tsx
  ✓ All checks passed
```

### Phase 2: Fix (Auto-Correct)

```bash
node .claude/skills/ds-component-lint/index.js button --fix
```

`--fix` writes exactly these changes:

- Inserts a placeholder JSDoc (`The <name> property`, …) above a `@Prop`, `@Event` or `@Method`
  that has none — rewrite the placeholder into a real description
- Rewrites `x: T = ''` → `x?: T` for an optional `@OneOf` prop, and strips the now-unneeded
  `''` sentinel out of the matching `CONST_ARRAY` in `.interfaces.ts`

Everything else is listed under "Not applied, fix by hand": a missing `@Type`/`@OneOf`, a
missing divider, a missing `@slot`/`@part` description, and a sentinel prop whose declaration
didn't match the expected pattern. A validator mismatch, a divider format problem and a bare
`.is-inverted` selector stay in the violation list only.

Also flagged for manual review after a sentinel fix, since these require judgment:

- Render logic in the same `.tsx` that compares the prop against `''` (`|| ''`, `=== ''`, ...)
- A method/property called directly on the prop (`this.prop.split(...)`) — now that the prop is optional, this needs a type-narrowing guard; `hasValue()` is a plain boolean check, not a TS type guard, so under `strict: true` these become real type errors. **Run `pnpm --filter @helvetia-design/core exec tsc --noEmit -p tsconfig.lib.json` after any `--fix` run that touches a prop's optionality.**
- Storybook `argTypes` defaults (`*.stories.ts` / `*.doc-config.ts`) referencing `''`
- Playwright page objects (`packages/playwright/src/lib/components/*.po.ts`) referencing `''`
- Unit tests (`*.spec.ts`) referencing `''`

## Warnings & Limitations

- **Complex types:** Unions and object types flagged for manual review; skill cannot auto-validate
- **Missing `.interfaces.ts`:** Enum validation skipped with warning if interfaces file not found
- **Validator type inference:** Relies on `.interfaces.ts` naming convention (`ButtonColor` → `BUTTON_COLORS`)

## Important Notes

**JSDoc Comments:** When adding or updating JSDoc comments for CSS variable properties in the SCSS file (`@prop`), do NOT include default values in parentheses. Only include the property name and description. Example:

- ✓ `@prop --button-color: Text color of the button`
- ✗ `@prop --button-color: Text color of the button (default: --ds-alias-text-color-white)`

## Related

See [STYLE_GUIDE.md](../../../docs/STYLE_GUIDE.md) for component standards.
