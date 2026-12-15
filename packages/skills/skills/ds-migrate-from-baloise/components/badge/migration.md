# badge

Migrate every `bal-badge` usage to `ds-badge`, or to `ds-status-label` when the badge shows a word. Init has already added the `@helvetia-design/*` packages. This task rewrites usages only.

The legacy folder has no child elements. Rewrite `bal-badge` only. The slotted number moves into the `value` prop.

## 1. Scan

`<project-root>` is the consumer project root that contains the app lockfile. When the skill is invoked from that root, use the current directory.

```bash
node <this-skill-directory>/scripts/scan-bal-badge.mjs <project-root>
```

The script prints one JSON object. `total` is the number of findings. `files` groups them by path. Each finding has `line` and `snippet`.

Show that list to the user grouped by file (path, line, snippet) and end with the total count.

Done when the user has seen every finding and the total. If `total` is 0, say there are no `bal-badge` usages to migrate and stop.

## 2. Confirm

Ask for one yes/no: rewrite every listed usage?

On no, stop with the files unchanged.

On yes, continue. Editing starts only after that answer.

Done when the user has answered.

## 3. Rewrite

Edit each finding yourself, using the mapping below. Read the whole element when attributes continue past the snippet's first line. This step is finished when every finding matches the mapping.

### Props

| old (`bal-badge`) | new (`ds-badge`) | handling |
| --- | --- | --- |
| slotted number or text | `value` | The default slot is gone. `<bal-badge>3</bal-badge>` becomes `<ds-badge value="3" label="…">`. Move a literal into `value`. Angular `{{ count }}` becomes `[value]="count"`, React `{count}` becomes `value={count}`. When the slot holds more than one expression or element, leave it and report it. A number above 99 shows as `99+` (`max`, default 99). |
| `label` (new) | `label` | A badge that shows a number needs `label`, a visually hidden text such as "3 unread messages" (the DS has no strings of its own). Add `label=""` with a `TODO` for the consumer and report every badge that shows a number, or the console warns. |
| `icon` | `icon` | Copy as-is, including `icon=""` and the `'...'` form, then apply the icon name rule from `shared/icons.md` to a non-empty literal. Legacy hid the slotted text when `icon` was set, so delete the slotted text. `ds-badge` shows the icon at every size. |
| `size` omitted or `size=""` | omit `size` | Leave `size` unset. Both render the base size. |
| `size="small"` / `small` (boolean) | `size="sm"` | Legacy `small` was an empty dot. Rewrite to `size="sm"` and delete the slotted content and the `icon`, which renders the 8px dot. Also rewrite `size='small'`, `size={"small"}` and `size={'small'}`. |
| `size="large"` / `large` (boolean) | `size="lg"` | Rewrite to the short value, same forms as above. |
| `color` omitted or `color=""` | omit `color` | Leave `color` unset. Both render the default `danger` look. |
| `color="grey"` | `color="disabled"` | Rename. Also rewrite `color='grey'`, `color={"grey"}`, and `color={'grey'}`. |
| `color="danger"` / `color="red"` | `color="danger"` | Both were aliases in the legacy component. `ds-badge` also has its own `red`, a different look. Collapse either spelling to `danger`. |
| `color="warning"` / `color="yellow"` | `color="warning"` | Same as above: `yellow` was an alias for `warning`. Collapse to `warning`. |
| `color="success"` / `color="green"` | `color="success"` | Same as above: `green` was an alias for `success`. Collapse to `success`. |
| `color="purple"` | `color="purple"` | Copy as-is. `ds-badge` has a `purple` color now. |
| `color` not a string literal | see handling | Do not guess a runtime color. HTML: leave the expression. React and Angular: keep it when the expression's type only admits `danger`, `info`, `success`, `warning`, `primary`, `purple`, `red`, `yellow`, `green`, `light-blue`, `disabled`, `invalid` or `done`. Otherwise apply Unmapped props and handlers (`SKILL.md`). Say in the report that these are the accepted colors. |
| `position="card"` / `position="button"` / `position="tabs"` | _(removed)_ | Delete the attribute in every form. A badge in a `ds-button` or `ds-tab` sits inline after the label by itself. For `card`, move the badge to `<ds-badge slot="badge">` inside the `ds-card` (top-right corner) and report it. |
| _(none)_ | `pulse` | Not a legacy prop. Leave it unset. |

### Status label

A badge that says a word ("Open", "Paid") is a state, not a count. It becomes `ds-status-label`, and the text stays in the default slot. This applies when the slotted content is literal text with at least one letter, no `icon` is set and the size is not `small`. A badge with `icon` or `size="small"` never showed its text, so it stays a `ds-badge` by the Props table. Digits with a sign or suffix only, such as `99+`, are a count and stay a `ds-badge`. When the slot holds an expression (`{{ status }}`, `{status}`), keep the `ds-badge` and report it, because the scan cannot tell a word from a number.

| old (`bal-badge`) | new (`ds-status-label`) | handling |
| --- | --- | --- |
| `color` omitted, `color=""`, `danger` or `red` | `color="danger"` | The legacy default was `danger`, the status label default is `grey`, so always write the color. |
| `color` `warning` / `yellow` | `color="warning"` | Collapse the alias. |
| `color` `success` / `green` | `color="success"` | Collapse the alias. |
| `color="info"` | `color="info"` | Copy as-is. |
| `color="grey"` | omit `color` | `grey` is the default. |
| `color="purple"` | `color="purple-light"` | There is no plain `purple`. Report each one, so the consumer can pick `purple-dark`. |
| `color` not a string literal | see handling | Keep the `ds-badge` and report it. The two components accept different colors. |
| `size` omitted or `size=""` | omit `size` | Both render the base size. |
| `size="large"` / `large` | omit `size` | There is no `lg` status label. Report each one. |
| `position="card"` | `slot="label"` | Delete `position` and put the status label in the `label` slot of the `ds-card`. Report it. |
| `position="button"` / `position="tabs"` | _(removed)_ | Delete the attribute and report the element. A status label is not made for a button or a tab. |

Do not add an `icon`. Report every status label written, so the consumer can set one and the state does not rely on color alone. In React and Angular import `DsStatusLabel` from `@helvetia-design/react` / `@helvetia-design/angular` instead of `DsBadge`.

```html
<!-- before -->
<bal-badge color="warning">Pending</bal-badge>

<!-- after -->
<ds-status-label color="warning">Pending</ds-status-label>
```

### Tags and imports

- **HTML**: `<bal-badge>` becomes `<ds-badge>`, including the closing tag.
- **Angular**: `<bal-badge>` becomes `<ds-badge>` in `.html` templates and in inline `template:` strings, including the closing tag. When a file imports `BalBadge` from `@baloise/ds-angular`, move only `BalBadge` to `import { DsBadge } from '@helvetia-design/angular'` and leave the other symbols on the `@baloise` import.
- **React**: `<BalBadge>` becomes `<DsBadge>` and `</BalBadge>` becomes `</DsBadge>`. Import `DsBadge` from `@helvetia-design/react`. When the existing `@baloise/ds-react` import also binds other symbols, move only `BalBadge` to `import { DsBadge } from '@helvetia-design/react'` and leave the other symbols on the `@baloise` import.

### Events

Neither `bal-badge` nor `ds-badge` emits any custom events.

### Methods

Neither component has any public methods.

## 4. Report

Write the report as `shared/report.md` describes, with the per-file summary under Files changed. Every item below gets its own line in the coverage checklist, found or none found.

Needs your attention when found:

1. Every badge that shows a number: it needs a `label` (accessible text) and has a `TODO`.
2. Every `position` that was deleted, with the card badges that must move to `slot="badge"`.
3. Every badge whose slot content could not move into `value`, including a slotted expression that may hold a word. Also: every word badge rewritten to `ds-status-label` (add an `icon`), with its deleted `size` or `position` and every `purple` that became `purple-light`.
4. Every `color` left as a non-literal expression, with the framework outcome (left in HTML, kept or removed (Unmapped) in React and Angular) and the list of accepted colors.

Coverage only, written to the file:

5. Every `color="grey"` renamed to `color="disabled"`.
6. Every `color="red"`, `"yellow"` or `"green"` collapsed to `"danger"`, `"warning"` or `"success"`.
7. Every `size="small"` (now a dot) or `"large"` rewritten to `"sm"` or `"lg"`.
8. Every slotted text deleted because `icon` is set.

Leave every change unstaged for the consumer to review, including `ds-migration-report.md`. Stop. Do not run `git add` or `git commit`.

Done when every numbered item has its line in `ds-migration-report.md`, the chat shows only the attention items and the pointer line, and the working tree is still unstaged.
