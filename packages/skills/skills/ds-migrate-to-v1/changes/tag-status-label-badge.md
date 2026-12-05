# Tag, status label and badge

Migrate the breaking split of `ds-tag` and `ds-badge`. A tag says what a thing is, a `ds-status-label` says what state it is in, a `ds-badge` says how many or "look here". The source of truth is the component source in `@helvetia-design/core`. The Storybook page "Tag, Status label and Badge" under Development/Migrations has the same rules with pictures.

Some of these changes fail silently. `<ds-badge>3</ds-badge>` still renders, as a dot. A tag with `color="success"` falls back to an unknown color. Run the scan even when the app builds.

## 1. Scan

```bash
node <this-skill-directory>/scripts/scan-v1.mjs <project-root>
```

The script prints one JSON object. `total` is the number of findings. `files` groups them by path. Each finding has `line` and `snippet`.

This change acts on these findings: every `ds-badge` with slotted content or a `position`, every `ds-tag` with an alert color (`success`, `info`, `warning`, `danger`), a mid-tone or `disabled` color, `size="md"` or a `position`, and every line that names a removed tag token (`--ds-tag-radius`, `--ds-tag-default-*`, `--ds-tag-close-gap`, `--ds-tag-size-md-*`, `--ds-tag-size-{sm,base,lg}-padding-y`, `--ds-tag-{success,info,warning,danger}-color-*`, `--ds-tag-{purple,red,yellow,green}-color-*`, `--ds-tabs-tab-badge-size`). Ignore the accordion findings, they belong to `changes/list-accordion.md`.

The scan cannot see a `ds-badge` or `ds-tag` that is already fine on its own but sits in a host that changed (a card, a button, a tab, a segment). Read the Hosts table in step 3 for every rewritten badge and tag, and search the files you touch for `ds-card`, `ds-button`, `ds-tab` and `ds-segment-item` that hold a badge or a tag.

Show the list to the user grouped by file (path, line, snippet) and end with the total count.

Done when the user has seen every finding and the total. If this change has no findings, say there is nothing to migrate and stop.

## 2. Confirm

Ask for one yes/no: rewrite every listed usage?

On no, stop with the files unchanged.

On yes, continue. Editing starts only after that answer.

Done when the user has answered.

## 3. Rewrite

Edit each finding yourself, using the mapping below.

### Tag

| old | new | handling |
| --- | --- | --- |
| `ds-tag color="success"` / `"info"` / `"warning"` / `"danger"` | `ds-status-label` with the same `color` | These described a state. Rename the tag, including the closing tag, and keep the color. Add `icon=""` with a `TODO`, so the state does not rely on color alone, and report each one. Drop `closable`, `selectable`, `count`, `size="lg"` and `disabled`, which `ds-status-label` does not have (it has `color`, `size` `xs`, `sm` or `base`, `icon` and `label`), and report each drop. |
| `ds-badge` with a state color and a word as text (`<ds-badge color="warning">Pending</ds-badge>`) | `ds-status-label color="warning" icon=""` | Same rewrite, the text stays as the label. |
| `color="purple"` / `"red"` / `"yellow"` / `"green"` | `color="<name>-light"` | The mid tone is gone. Use `-light` and report that `-dark` is the other choice. |
| `color="disabled"` | _(removed)_ | Delete the attribute and write the boolean `disabled`. |
| `color` of `grey`, `primary`, `white` or `<name>-light` / `<name>-dark` | unchanged | Current values. |
| `[color]`, `color={x}` | see handling | Dynamic. Leave it and report it. The tag colors are `grey`, `primary`, `white`, and `purple`, `red`, `yellow`, `green` in `-light` and `-dark`. State colors go to `ds-status-label`. |
| `size="md"` | `size="base"` | `md` still renders as `base` and logs a warning. Rewrite the value. |
| `position="left"` / `"center"` / `"right"` | _(removed)_ | Delete the attribute. When the tag sits in a `ds-card`, see Card. |

Behaviour rules to report when a rewritten or scanned tag breaks them: `closable` works on `base` only (ignored with a console warning on `sm` and `lg`), `lg` is display-only, a tag with `count` cannot be `selectable` or `closable`, and `selectable` wins over `closable`. The text is no longer bold, and `base` is 32px, `sm` 24px and `lg` 48px.

### Badge

| old | new | handling |
| --- | --- | --- |
| slotted number | `value` | The default slot is gone. `<ds-badge color="danger">3</ds-badge>` becomes `<ds-badge color="danger" value="3" label="">`. Angular `{{ count }}` becomes `[value]="count"`, React `{count}` becomes `value={count}`. When the slot holds more than one expression or an element, leave it and report it. A number above `max` (99 by default) shows as `99+`. |
| _(none)_ | `label` | Every badge that shows a number, a dot, an icon, `done` or `invalid` needs a `label` (for example "3 unread messages"), or it logs a console warning. Write `label=""` with a `TODO` and report every one. Screen readers read it instead of the number. |
| slotted text that is a word | `ds-status-label` | See Tag. |
| `position="card"` / `"button"` / `"tabs"` / any `position` | _(removed)_ | Delete the attribute, then place the badge by its host, see Hosts. |
| `size="sm"` used as a dot | omit `value` and `icon` | A dot is a badge without `value` and `icon` at any size. `sm` is now 24px and shows its text and icon. Report each badge whose size you cannot judge. |
| `color` | unchanged | Current values: `danger`, `info`, `success`, `warning`, `primary`, `purple`, `red`, `yellow`, `green`, `light-blue`, `disabled`, `invalid`, `done`. A `warning`, `info`, `success` or `danger` badge that says a state in words became a `ds-status-label`, see above. |
| `size` | unchanged | Current values: `xs` (20px), `sm`, `base`, `lg`. A list step in an ordered `ds-list` uses `base` instead of `lg`, and is placed with `slot="icon"` on the `ds-item`. |

### Hosts

| host | now |
| --- | --- |
| `ds-button`, `ds-tab` | The badge is the default slot, inline after the label, no `position`. Set `size="sm"` yourself. It takes the host text color at 20%, `color="danger"` keeps the solid red. The `ds-button` `a11y-label` replaces the button's name, so write the count into it and report each button that has one. |
| `ds-card` | `<ds-badge slot="badge">`, pinned top-right. A tag or status label goes to `slot="label"`, and `label-position` on the card (`left`, the default, `center`, `right`) takes the old `position` of the tag. Report each card, because the card no longer places the first `ds-badge` or a `ds-tag[position]` by itself. A state such as "Bestseller" is a `ds-status-label` in `slot="label"`. |
| `ds-segment-item` | `badge` (a number) and `badge-label` props instead of a slotted badge. Report the `badge-label` TODO. |
| `ds-status-label` | `<ds-badge slot="badge">`, one icon-only badge, no dot. |

```html
<!-- before -->
<ds-card>
  <ds-tag position="right" color="yellow-dark">Discount</ds-tag>
  <ds-badge color="danger">3</ds-badge>
</ds-card>

<!-- after -->
<ds-card label-position="right">
  <ds-tag slot="label" color="yellow-dark">Discount</ds-tag>
  <ds-badge slot="badge" size="sm" value="3" label=""></ds-badge> <!-- TODO label -->
</ds-card>
```

The `ds-card-header` no longer positions badges or tags. The CSS-only `.ds-card` has no replacement.

### Close

`ds-close` has two new props: `action` (`close` by default, or `remove`) picks the accessible name, and `subject` is appended to it ("Remove Auto"). Corners now match the button, not a circle. Nothing breaks. Do not edit, report each `ds-close` inside a removable item for a decision on `action="remove"`.

### Tokens and CSS

For each line that names a removed token, rewrite it where there is a replacement and report the others:

| removed | use instead |
| --- | --- |
| `--ds-tag-radius` | The radius follows the size. Override `--tag-radius`, or report. |
| `--ds-tag-default-color-*` | `--ds-tag-grey-color-*` |
| `--ds-tag-close-gap` | _(none)_ report |
| `--ds-tag-size-md-*` | `--ds-tag-size-base-*` |
| `--ds-tag-size-{sm,base,lg}-padding-y` | The heights are fixed, use `--ds-tag-size-*-height` |
| `--ds-tag-{success,info,warning,danger}-color-*` | `--ds-status-label-{success,info,warning,danger}-color-*` |
| `--ds-tag-{purple,red,yellow,green}-color-*` | `--ds-tag-{color}-light-*` or `--ds-tag-{color}-dark-*`, `-light` by default |
| `--ds-tabs-tab-badge-size` | Set `size` on the badge |

CSS-only `.ds-tag` keeps only its static look. The color classes `is-success`, `is-info`, `is-warning`, `is-danger` and the mid tones are removed, and `is-left`, `is-center` and `is-right` inside `.ds-card` do nothing. There is no CSS-only status label. Search the app for these classes, report each, and do not rewrite them.

## 4. Report

Write the report as `ds-v1-migration-report.md` describes in `SKILL.md`, with the section title `<date> tag-status-label-badge`. Every item below gets its own line in the coverage checklist, found or none found.

Needs your attention when found:

1. Every `ds-badge` that shows a number, a dot, an icon, `done` or `invalid`: it needs a `label` and has a `TODO`.
2. Every tag or badge turned into a `ds-status-label`, with its `icon` `TODO` and every dropped `closable`, `selectable`, `count`, `disabled` or `size="lg"`.
3. Every badge whose slot content could not move into `value`.
4. Every `position` that was deleted, with the host (card, button, tab, segment item) and where the badge or tag went.
5. Every card, with the `slot="badge"`, `slot="label"` and `label-position` it needs.
6. Every `ds-button` with an `a11y-label` that holds a badge, and every `ds-segment-item` with a `badge-label` `TODO`.
7. Every dynamic `color` or `size` left as it is.
8. Every `size="sm"` badge whose dot or text look was not clear, and every tag that breaks a behaviour rule.
9. Every removed token with no replacement, and every CSS-only class (`is-success`, `is-left`, ...) that no longer works.

Coverage only, written to the file:

10. Every `size="md"` rewritten to `size="base"`.
11. Every mid-tone tag color rewritten to `-light`, and every `color="disabled"` rewritten to `disabled`.
12. Every removed token that was rewritten to its replacement.
13. Every `ds-close` found in the touched files, noted for `action` and `subject`.

Leave every change unstaged for the consumer to review, including `ds-v1-migration-report.md`. Stop. Do not run `git add` or `git commit`.

Done when every numbered item has its line in `ds-v1-migration-report.md`, the chat shows only the attention items and the pointer line, and the working tree is still unstaged.
