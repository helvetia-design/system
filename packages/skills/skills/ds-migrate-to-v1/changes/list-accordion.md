# List accordion

Migrate the removed accordion use case of `ds-item` and `ds-list`. There is no deprecation period and no shim: every accordion row of a list becomes a `ds-accordion-list` row. The source of truth is the `ds-accordion-list` component source in `@helvetia-design/core` and ADR 0042.

Nothing warns at build time. A `ds-item variant="accordion"` no longer opens, and its `accordion-content` slot is not rendered.

## 1. Scan

```bash
node <this-skill-directory>/scripts/scan-v1.mjs <project-root>
```

The script prints one JSON object. `total` is the number of findings. `files` groups them by path. Each finding has `line` and `snippet`.

This change acts on these findings: every `ds-item` with `variant="accordion"` or an `accordion-group`, `accordion-marker`, `accordion-marker-position` or `accordion-open` attribute (camelCase and bound forms too), every `ds-list` with an `accordion` or `nested-accordion` variant, every `dsAccordionToggle`, `dsAccordionOpened` and `dsAccordionClosed` listener (and `onDsAccordion*` in React), every `slot="accordion-content"`, every `ds-item::part(accordion)` or `::part(accordion-content)`, every `--ds-list-item-accordion-padding-y`, every `<details>` inside `<ul class="ds-list">`, and every `.ds-list ... details` selector. Ignore the tag, status label and badge findings, they belong to `changes/tag-status-label-badge.md`.

Show the list to the user grouped by file (path, line, snippet) and end with the total count.

Done when the user has seen every finding and the total. If this change has no findings, say there is nothing to migrate and stop.

## 2. Confirm

Ask for one yes/no: rewrite every listed usage?

On no, stop with the files unchanged.

On yes, continue. Editing starts only after that answer.

Done when the user has answered.

## 3. Rewrite

Edit each finding yourself, using the mapping below. Read the whole `ds-item` (its children and its list) before deciding the shape. This step is finished when every finding matches the mapping.

### Shape: a row, not an item

An accordion `ds-item` becomes a `ds-accordion-list` row. The old item showed `icon`, `label`, `description` and the default and `content` slots in the summary, and the `accordion-content` slot in the collapsible body. Now the summary goes in `slot="summary"` and the body in `slot="content"`.

- **Summary, static label only** (no description, no icon, no slotted children): `<span slot="summary">Title</span>`.
- **Summary, anything else:** wrap `slot="icon"` children (drop the `slot` attribute), the static label text, the static description text and the default and `content` slot children in order in one `<div slot="summary">`. A label or description that is not static text (interpolation, binding, markup) stays as an element inside the div and is reported. Never guess a label.
- **Body:** one element child of `slot="accordion-content"` takes `slot="content"` instead. Text or several children go in `<div slot="content">`. A nested `ds-list` in the body goes in `<section slot="content">` and its accordion items are rewritten by this same rule. Never put `slot="content"` on a `ds-list` itself: in HTML, `innerHTML` and server rendering the first nested `<li>` would close the outer `<li>`. When the nested list holds only accordion items, drop its `ds-list` and write its rows directly as `<ds-accordion-list slot="content">`, with its `size` and `inverted` moved onto them.
- **Accordion-only list** (every item is an accordion): drop the `ds-list` and write the rows stacked, one after the other. Move the list's `size="lg"` and `inverted` onto every row.
- **Mixed list** (accordion items next to normal items): keep the `ds-list` and wrap each row in `<li>`: `ds-item` rows and `<li><ds-accordion-list>` rows sit side by side, and `size="lg"` and `inverted` cascade to both. Report each mixed list.

```html
<!-- before -->
<ds-list>
  <ds-item variant="accordion" label="Coverage" accordion-marker="plus" accordion-group="faq">
    <p slot="accordion-content">Details</p>
  </ds-item>
</ds-list>

<!-- after, accordion-only list -->
<ds-accordion-list marker="plus" group="faq" summary-level="h5">
  <span slot="summary">Coverage</span>
  <p slot="content">Details</p>
</ds-accordion-list>

<!-- after, mixed list: ds-list and li stay -->
<ds-list>
  <li>
    <ds-accordion-list marker="plus" group="faq" summary-level="h5">
      <span slot="summary">Coverage</span>
      <p slot="content">Details</p>
    </ds-accordion-list>
  </li>
</ds-list>
```

### Props, events, parts and tokens

| old | new | handling |
| --- | --- | --- |
| `variant="accordion"` | `ds-accordion-list` | See Shape. Also delete `variant` from the row. |
| `accordion-group` / `accordionGroup` | `group` | Copy the value. A group name works across `ds-accordion-list` and `ds-accordion`. |
| `accordion-marker` / `accordionMarker` | `marker` | Copy as-is. Values: `plus`, `plus-minus`, `none`. |
| `accordion-marker-position` / `accordionMarkerPosition` | `marker-position` | Copy as-is. Values: `left`, `right`. |
| `accordion-open` / `accordionOpen` | `open` | Copy as-is, in every form including a binding. |
| `label-level` / `labelLevel` | `summary-level` | Copy `h1` to `h5`. When absent, write `summary-level="h5"`: the old label tag was `h5`, the new default is `h3`. Report each, so the heading outline is checked. |
| `label-size` / `labelSize` | _(no equivalent)_ | `ds-accordion-list` has no label size. Drop it and report each one. |
| `description`, `action-icon`, `href`, `target`, `rel`, `download` | _(no equivalent)_ | `description` goes into the summary, see Shape. Drop the rest, they never applied to an accordion item, and report each drop. |
| `disabled` | `disabled` | Copy as-is. |
| `inverted`, `size="lg"` | `inverted`, `size="lg"` | Copy as-is onto the row. An explicit `size` on the row wins over the `ds-list` size. |
| `dsAccordionToggle` / `dsAccordionOpened` / `dsAccordionClosed` | `dsToggle` / `dsOpened` / `dsClosed` | Rename in every form: `(dsAccordionToggle)` becomes `(dsToggle)`, `onDsAccordionToggle` becomes `onDsToggle`, `addEventListener('dsAccordionToggle', ...)` becomes `'dsToggle'`. Move the listener to the row. The detail is the same toggle detail. |
| `slot="accordion-content"` | `slot="content"` | See Shape. |
| `ds-item::part(accordion)` | `ds-accordion-list` (the element itself) | The row has no `accordion` part. Its parts are `header`, `summary`, `marker` and `content`. Drop `::part(accordion)` and style the element. |
| `ds-item::part(accordion-content)` | `ds-accordion-list::part(content)` | Rename. |
| `--ds-list-item-accordion-padding-y` | _(removed)_ | The token is gone and has no replacement. Delete the declaration and report it. |
| `ds-list` `variant="accordion"` / `"nested-accordion"` | _(removed)_ | The variants are gone, see Shape for the rows. |

### CSS-only accordion

`<details>` inside `<ul class="ds-list">` and the `ul.ds-list li details` selector lost their styling. There is no CSS-only replacement yet. Do not rewrite them to the web component on your own, because `<details>` and the web component differ in markup and behavior. Report each one with file and line, and offer `ds-accordion-list` as the replacement.

## 4. Report

Write the report as `ds-v1-migration-report.md` describes in `SKILL.md`, with the section title `<date> list-accordion`. Every item below gets its own line in the coverage checklist, found or none found.

Needs your attention when found:

1. Every mixed list (accordion rows next to normal items), kept as a `ds-list` with `<li>` rows.
2. Every `summary-level` written or defaulted to `h5`, so the heading outline is checked.
3. Every label or description that was not static text and stayed inside the summary.
4. Every dropped `label-size`, `action-icon`, `href`, `target`, `rel` or `download`.
5. Every event listener that was renamed, with its file, because the handler may read the detail.
6. Every `--ds-list-item-accordion-padding-y` declaration that was deleted.
7. Every `::part` selector that was rewritten.
8. Every CSS-only `<details>` accordion or `.ds-list details` selector, left as it is.
9. Every nested list in an accordion body, and how it was rewritten.

Coverage only, written to the file:

10. Every `variant="accordion"` item rewritten to a `ds-accordion-list` row.
11. Every accordion-only list unwrapped into stacked rows.
12. Every `accordion-*` prop renamed to `group`, `marker`, `marker-position` or `open`.
13. Every `slot="accordion-content"` rewritten to `slot="content"`.

Leave every change unstaged for the consumer to review, including `ds-v1-migration-report.md`. Stop. Do not run `git add` or `git commit`.

Done when every numbered item has its line in `ds-v1-migration-report.md`, the chat shows only the attention items and the pointer line, and the working tree is still unstaged.
