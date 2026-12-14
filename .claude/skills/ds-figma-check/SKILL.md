---
name: ds-figma-check
description: Check, code-side only, whether a component's `<name>.figma.md` still covers its code — props, enum values, @parts, family members — and draft a GitHub issue for every gap. No Figma access, nothing built. Use in a code playbook's Ship step, or when asked whether a component's Figma mapping is up to date.
---

# ds-figma-check

Does the Figma mapping file still describe the code? Code is the source and Figma the mirror, so
a code run never edits Figma: it names the gap, and a later `/ds-figma` run closes it.

**Code-side only.** No Figma MCP, no dev server, no edit to `<name>.figma.md`, the Figma file or
`docs/component-status.md`. The only file written is the issue draft.

## Run

Once per family whose code the run changed. Pass the owner's name, with or without `ds-` (`tag`,
`ds-tag`), or a sub-component's folder path
(`packages/core/src/components/forms/radio/radio-group`): sub-component names do not resolve.
Exit 1 is a failing row; exit 2 means nothing was checked (unknown component).

```bash
node .claude/skills/ds-figma-build/scripts/check-mapping-coverage.mjs <component> --drift
```

No `<name>.figma.md` in the family → the component is not in Figma yet: report `not in Figma`
and stop. `docs/component-status.md` tracks it, and `ds-new` drafted its issue, so none here.

`--drift` prints only what a code change can break, one row each:

| Row                         | Fails when                                                                                                 |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `family members`            | the family has no single owner (no, or several, Storybook pages)                                           |
| `<tag>: mapping file`       | a family member has no `<member>.figma.md`                                                                 |
| `<tag>: valid YAML`         | a section of the mapping file does not parse — see below                                                   |
| `<tag>: listed in owner`    | a sub-component is not in the owner's `nested:` list                                                       |
| `<tag>: props`              | a public `@Prop()` has no mapping row (`excluded` rows count as covered)                                   |
| `<tag>: mapped props exist` | a mapped prop is gone from code (removed or renamed) — Figma must drop it                                  |
| `<tag>: @deprecated …`      | a `@deprecated` prop is still mapped as live — Figma must drop it                                          |
| `<tag>: \`<prop>\` values`  | an enum value is in neither `options` nor `figmaOptions`, or an option Figma still shows is gone from code |
| `<tag>: parts in anatomy`   | a `@part` has no anatomy entry                                                                             |

`valid YAML` failing is no Figma work, but the rows read from the broken section are unreliable.
List it in the issue as **mapping file** (the section and the parser message); `ds-figma-map`
fixes it in the `/ds-figma` run. Read that section by hand before trusting a `props` or `values`
row.

A `skip` row is an enum the script could not resolve (a literal union, not
`(typeof CONST)[number]`): compare its values with the row's `options` by hand.

**The script cannot see everything.** A `@deprecated` or removed enum value, `@part`, slot or
Component token leaves every row green. In `ds-deprecate` and `ds-remove` the brief (or the
`@deprecated` JSDoc) names what goes: check by hand that the mapping file no longer shows it as
live, and list it as a **removal** gap if it does. The same holds for a changed slot or
Component token in `ds-feature` and `ds-fix`: read the diff, then the mapping rows that name it.
`mapped props exist` also skips `text`, `excluded` and `deprecated` rows: a removed or renamed
prop that is mapped as a text property (`label`, `heading`) passes, so check those by hand too.

## Sort the gaps

Split every failing item by the run's diff (`git diff main...HEAD` plus the working tree):

- **This run** — the prop, value, part or member appears in the diff. This run made Figma stale.
- **Already stale** — older drift. It still goes in the issue, under its own heading, so the
  Figma run closes both at once.

Every row passes → report `figma.md up to date` and stop. No issue.

## Draft the issue

One issue per family, through `ds-github-issue` (duplicate check first: an open
`Figma component` issue of that component gets the new gaps as a `ds-github-reply` comment instead).

- Template: `chore_report.yml`. Title: `:wrench: chore(<component>): Figma component misses <what>`,
  the symptom a designer sees (`misses the selected state`, `still shows the removed info color`).
- Labels: `🔧 chore`, `🎨 design`.
- Body: the two groups above, one line per gap with the code location (`<name>.tsx:<line>`,
  `<name>.interfaces.ts:<line>`) and the kind of Figma work — **build**, "needs the Figma part"
  (added prop, value, part or member), **removal** (`@deprecated` or removed in code) or
  **mapping file** (broken YAML). Acceptance criteria: the
  `--drift` run passes, and `ds-figma-review` passes against the live file. End with the
  command that closes it: `/ds-figma ds-<name>`.

The draft goes to `docs/plans/github/`; the playbook's last gate approves and posts it with the PR.

## Report

- The `--drift` table, or `not in Figma` / `figma.md up to date`
- The gaps by group, each **build** gap as "`<what>` needs the Figma part", and the issue draft
  path (or the issue it comments on)
