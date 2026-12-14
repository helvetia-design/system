# tag

Migrate every `bal-tag` usage to `ds-tag`, or to `ds-status-label` for the alert colors. Init has already added the `@helvetia-design/*` packages. This task rewrites usages only.

The legacy folder has one child, `bal-tag-group`. It is part of this migration and becomes `ds-tag-group`. Neither element has public methods.

## 1. Scan

`<project-root>` is the consumer project root that contains the app lockfile. When the skill is invoked from that root, use the current directory.

```bash
node <this-skill-directory>/scripts/scan-bal-tag.mjs <project-root>
```

The script prints one JSON object. `total` is the number of findings. `files` groups them by path. Each finding has `line` and `snippet`.

Show that list to the user grouped by file (path, line, snippet) and end with the total count.

Done when the user has seen every finding and the total. If `total` is 0, say there are no `bal-tag` usages to migrate and stop.

## 2. Confirm

Ask for one yes/no: rewrite every listed usage?

On no, stop with the files unchanged.

On yes, continue. Editing starts only after that answer.

Done when the user has answered.

## 3. Rewrite

Edit each finding yourself, using the mapping below. Read the whole element when attributes continue past the snippet's first line. This step is finished when every finding matches the mapping or is left in place and reported.

When a finding is in an Angular `x.component.html`, also open the `x.component.ts` with the same basename. The class often handles `balCloseClick` without naming the tag, so the scan cannot see it.

### Props

| old (`bal-tag`) | new (`ds-tag`) | handling |
| --- | --- | --- |
| `closable`, `disabled` | `ds-tag`: same | Copy as-is, including the boolean attribute form and `[closable]="..."` / `closable={...}` bindings. `closable` is ignored on `size="sm"` (warning in the console), and ignored on a `selectable` tag. |
| `invalid` | _(no equivalent)_ | Delete it in every form (`invalid`, `invalid="true"`, `[invalid]="x"`, `invalid={x}`). `ds-tag` has no `invalid` prop and no invalid look. Report each one, so the consumer can signal the error another way, for example with a `ds-status-label color="danger"`. |
| `position` `left` / `center` / `right` | _(removed)_ | Delete the attribute in every form. The card owns the placement now: report the element, so the consumer moves it into the card as `<ds-tag slot="label">` and sets `label-position` (`left` default, `center`, `right`) on the `ds-card`. |
| `size` omitted or `size=""` | omit `size` | Leave `size` unset. Both render the base size. |
| `size="small"` | `size="sm"` | Rewrite to the short value. Also rewrite `size='small'`, `size={"small"}` and `size={'small'}`. |
| `size="medium"` | omit `size` | Delete the attribute. `md` is a deprecated alias of `base` and logs a warning, so go straight to the default. Same forms as above. |
| `size="large"` | `size="lg"` | Same forms as above. |
| `size` not a string literal | see handling | Do not guess a runtime size. HTML: leave the expression. React and Angular: keep it when the expression's type only admits `sm`, `base` or `lg`. Otherwise apply Unmapped props and handlers (`SKILL.md`). Say in the report that `sm`, `base` and `lg` are the accepted values. `ds-tag` logs a validation error for `small`, `medium` and `large`. |
| `color` omitted or `color=""` | omit `color` | Leave `color` unset. The default is `grey`. |
| `color="grey"` / `color="blue"` | omit `color` | Delete the attribute. The default `ds-tag` is grey, and `blue` had no style of its own in the legacy component. Mention each `blue`. |
| `color="primary"` | `color="primary"` | Copy as-is, including the `'...'`, `{"..."}` and `{'...'}` forms. |
| `color="info"` / `success` / `warning` / `danger` | `<ds-status-label color="…">` | These are states, not categories. Change the element to `ds-status-label` (see Status label below) and keep the color name. |
| `color="disabled"` | `disabled` | Delete the `color` attribute and add the boolean `disabled`. `disabled` is a prop only, not a color. |
| `color="purple"` / `red` / `yellow` / `green` | `color="<color>-light"` | The plain middle tones are gone. Rewrite to the `-light` color and report each one, so the consumer can pick `-dark` where the old look was strong. |
| `color` `purple-dark` / `red-dark` / `yellow-dark` / `green-dark` / `purple-light` / `red-light` / `yellow-light` / `green-light` | same | Copy as-is. |
| `color` not a string literal | see handling | Do not guess a runtime color. HTML: leave the expression. React and Angular: keep it when the expression's type only admits `grey`, `primary`, or `purple`, `red`, `yellow`, `green` with `-dark` or `-light`. Otherwise apply Unmapped props and handlers (`SKILL.md`). Say in the report that these values are accepted and that the alert colors moved to `ds-status-label`. |
| `light` together with `color` `purple` / `red` / `yellow` / `green` | `color="<color>-light"` | Merge the two: `color="purple" light` becomes `color="purple-light"`, and delete `light`. Keep the original quote form. Both the boolean `light` and `light="true"` count. `ds-tag` has no `light` prop. |
| `light` with any other color, or without a color | _(no equivalent)_ | Delete the attribute. Legacy defined light styles only for `purple`, `red`, `yellow` and `green`, so it had no effect there. Mention each one. |
| `light` or `color` is a binding next to the other | see handling | When either one is not a string literal, the two cannot be merged safely. HTML: leave both attributes in place. React and Angular: `ds-tag` has no `light` prop, so apply Unmapped props and handlers (`SKILL.md`) to `light`, and handle `color` by the rows above. Report the element so the consumer picks the `-light` color by hand. |
| `transparent` | _(no equivalent)_ | Internal legacy prop. Delete the attribute and mention each one. |

The new `ds-tag` also offers `icon`, `selectable` + `selected` (event `dsChange`, `detail` is the new boolean) and `count`. None of them has a legacy counterpart, nothing to migrate.

### Status label

`bal-tag` with `color` `info`, `success`, `warning` or `danger` becomes `ds-status-label` (one job: a state, one per item, never clickable). The element is renamed and the props map like this:

| old (`bal-tag`) | new (`ds-status-label`) | handling |
| --- | --- | --- |
| `color` `info` / `success` / `warning` / `danger` | same | Copy as-is. |
| `size` small / omitted / medium | `size="sm"` / omit / omit | `ds-status-label` has `xs`, `sm` and `base`. `medium` is the base size. |
| `size="large"` | omit `size` | There is no `lg` status label. Report each one. |
| `closable`, `disabled`, `position`, `invalid` | _(none)_ | Delete the attribute and report each one. A status label is never clickable and cannot be removed. When the old tag was removable, keep a `ds-tag` instead. |
| `balCloseClick` listener | _(none)_ | Delete the listener together with `closable`, and report it. |

For an icon before the text, set the `icon` prop on the status label. A slotted `<ds-icon>` is not needed. In React and Angular import `DsStatusLabel` from `@helvetia-design/react` / `@helvetia-design/angular` instead of `DsTag`.

### Tags and imports

- **HTML**: `<bal-tag>` becomes `<ds-tag>` and `<bal-tag-group>` becomes `<ds-tag-group>`, including the closing tags. `bal-tag-group` has no props to map.
- **Angular**: the same tags rewrite in `.html` templates and in inline `template:` strings. When a file imports `BalTag`, `BalTagGroup` or `BalTagBundle` from `@baloise/ds-angular`, replace all of them with `import { DsTag, DsTagGroup } from '@helvetia-design/angular'`, listing only the symbols the file's templates now use. Leave the other symbols on the `@baloise` import. `BalTagBundle` was an array of both legacy classes. In an `imports:` list it becomes the same symbols.
- **React**: `<BalTag>` becomes `<DsTag>` and `</BalTag>` becomes `</DsTag>`. `<BalTagGroup>` becomes `<DsTagGroup>`. Import only the used symbols from `@helvetia-design/react`. When the existing `@baloise/ds-react` import also binds other symbols, move only `BalTag` and `BalTagGroup` and leave the rest on the `@baloise` import.

### Events and methods

| old | new | handling |
| --- | --- | --- |
| `balCloseClick` | `dsCloseClick` | Rewrite `addEventListener('balCloseClick'` to `addEventListener('dsCloseClick'`. Angular: `(balCloseClick)` becomes `(dsCloseClick)`. React: `onBalCloseClick` becomes `onDsCloseClick`. |
| event `detail` | same | Both versions emit the `MouseEvent` of the click as `detail`. Leave each handler body as it is. `ds-tag` renders the close button, and so emits `dsCloseClick`, only when `closable` is set and `disabled` is not. |
| methods | _(none)_ | Neither `bal-tag` nor `ds-tag` has public methods. |

`balCloseClick` is emitted only by `bal-tag`, so rewriting it never touches another component. The scan lists it, and the sibling `.ts` file, so a listener that never names the tag is still reached.

## 4. Report

Write the report as `shared/report.md` describes, with the per-file summary under Files changed. Every item below gets its own line in the coverage checklist, found or none found.

Needs your attention when found:

1. Every element whose `color`, `size` or `light` is a dynamic binding, with the framework outcome (left in HTML, kept or removed (Unmapped) in React and Angular) and the accepted values named in the Props table. Name file and line. Also: every `position` that was deleted (move the tag to the card `label` slot), every alert tag moved to `ds-status-label` with its deleted props, and every mid-tone `color` moved to `-light`.
2. Every ambient type reference `BalProps.BalTagColor`, `BalProps.BalTagSize`, `BalProps.BalTagPlacement` and `BalEvents.BalTagCloseClick*`. `BalTagPlacement` has no replacement: placement moved to the card. The scan cannot see them. Grep for them and rename by hand. It does list `HTMLBalTagElement`.
3. Every legacy `bal-tag`, `bal-tag__label` and `bal-tag__close` class, `--bal-tag-*` custom property and `data-testid="bal-tag-label"` / `data-testid="bal-tag-close"` selector. They no longer match, because `ds-tag` uses shadow DOM. It exposes `part="label"` and the `--tag-*` custom properties instead.
4. Every selector or test on `aria-disabled`. Legacy `bal-tag` set `aria-disabled` on its host when `disabled`. `ds-tag` reflects the `disabled` attribute and does not set `aria-disabled`.
5. Every `.bal-tag-group` class selector. It does not carry over to the shadow DOM `ds-tag-group`.

Coverage only, written to the file:

6. Every `light` merged into a `-light` color.
7. Every `size` rewritten to `sm` / `lg`, and every `size="medium"` that was deleted.
8. Every deleted `color="grey"` and `color="blue"`, and every `color="disabled"` that became `disabled`.
9. Every deleted `light`, `transparent` and `invalid`.
10. Every `balCloseClick` listener renamed.
11. Every import that changed.

Leave every change unstaged for the consumer to review, including `ds-migration-report.md`. Stop. Do not run `git add` or `git commit`.

Done when every numbered item has its line in `ds-migration-report.md`, the chat shows only the attention items and the pointer line, and the working tree is still unstaged.
