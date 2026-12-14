---
name: ds-component-lint
description: Lint and fix DS components for style-guide compliance — prop validation, divider comments, lifecycle hooks. Use when building, reviewing or asked to lint a component.
---

# Lint Component

Checks and fixes Helvetia Design System components against the STYLE_GUIDE. Two phases: **Check** (report violations) and **Fix** (auto-correct issues).

## Quick Start

Check a component for violations:

```bash
ds-component-lint button
```

Output: Human-readable report of violations (to terminal and Claude context).

Fix violations:

```bash
ds-component-lint button --fix
```

Output: Summary of changes written to files.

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

- Section dividers exist only for sections with content
- Format: Unicode dashes, correct spacing
- Sections appear in order: PUBLIC PROPERTY API → LIFECYCLE → PUBLIC LISTENERS → PUBLIC METHODS → EVENT HANDLERS → PRIVATE METHODS → RENDER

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
ds-component-lint button
```

Scans component and sub-components (e.g., `carousel` scans `carousel/carousel.tsx` and `carousel/carousel-item.tsx`). Reports to terminal:

```
✓ carousel/carousel.tsx
  ✓ Documentation: All props, events, methods documented
  ✓ Dividers: Present sections correctly ordered
  ✓ Props: All 12 props have validators

⚠ carousel/carousel-item.tsx
  ⚠ Missing JSDoc documentation for @Prop "disabled"
  ⚠ Missing JSDoc documentation for @Event "dsChange"
  ✗ Dividers: PUBLIC LISTENERS section missing (but @Listen() methods present)
  ✗ Props: "value" (string) has @Type('number') — type mismatch
```

### Phase 2: Fix (Auto-Correct)

```bash
ds-component-lint button --fix
```

Auto-corrects issues:

- ✅ Adds missing JSDoc comments for `@Prop`, `@Event`, and `@Method` decorators
- ✅ Adds/fixes divider comments with correct formatting
- ✅ Adds missing `@Type`/`@OneOf` decorators (matches types via `.interfaces.ts`)
- ✅ Rewrites `x: T = ''` → `x?: T` for optional `@OneOf` props, and strips the now-unneeded `''` sentinel out of the matching `CONST_ARRAY` in `.interfaces.ts`
- ✅ Writes changes to `.tsx` and `.interfaces.ts` files

**Not auto-fixed** — flagged as warnings for manual review instead, since these require judgment:

- Render logic in the same `.tsx` that compares the prop against `''` (`|| ''`, `=== ''`, ...)
- A method/property called directly on the prop (`this.prop.split(...)`) — now that the prop is optional, this needs a type-narrowing guard; `hasValue()` is a plain boolean check, not a TS type guard, so under `strict: true` these become real type errors. **Run `tsc --noEmit` after any `--fix` run that touches a prop's optionality.**
- Storybook `argTypes` defaults (`*.stories.ts` / `*.doc-config.ts`) referencing `''`
- Playwright page objects (`packages/playwright/src/lib/components/*.po.ts`) referencing `''`
- Unit tests (`*.spec.ts`) referencing `''`

Reports summary of changes:

```
✓ carousel/carousel-item.tsx
  • Added JSDoc for @Prop "disabled"
  • Added JSDoc for @Event "dsChange"
  • Added PUBLIC LISTENERS divider comment
  • Fixed validator: "value" now @Type('string')
```

## Examples

### Example 1: Button Component

Check button:

```bash
ds-component-lint button
```

If button is compliant, no violations reported.

### Example 2: Carousel with Sub-Components

Check carousel and carousel-item together:

```bash
ds-component-lint carousel
```

Reports violations in both `carousel/carousel.tsx` and `carousel/carousel-item.tsx`.

## Warnings & Limitations

- **Complex types:** Unions and object types flagged for manual review; skill cannot auto-validate
- **Missing `.interfaces.ts`:** Enum validation skipped with warning if interfaces file not found
- **Validator type inference:** Relies on `.interfaces.ts` naming convention (`ButtonColor` → `BUTTON_COLORS`)

## Important Notes

**JSDoc Comments:** When adding or updating JSDoc comments for CSS variable properties in the SCSS file (`@prop`), do NOT include default values in parentheses. Only include the property name and description. Example:

- ✓ `@prop --button-color: Text color of the button`
- ✗ `@prop --button-color: Text color of the button (default: --ds-alias-text-color-white)`

## Related

See [STYLE_GUIDE.md](../../docs/STYLE_GUIDE.md) for component standards.
