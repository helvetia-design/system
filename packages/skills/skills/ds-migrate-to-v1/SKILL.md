---
name: ds-migrate-to-v1
description: Migrate a consuming app that already uses Helvetia Design System `ds-*` 0.x components to v1, the next major. Use when upgrading `@helvetia-design/*` across the major and fixing the breaking changes in ds-tag, ds-badge, ds-status-label, ds-card, ds-item and ds-list.
---

# ds-migrate-to-v1

This skill edits files in the consumer's repository and leaves every change unstaged, including the report file `ds-v1-migration-report.md` described under Report file. Reviewing and committing is the consumer's job. This skill never runs `git add` or `git commit`.

Read script output from stdout. Do not write scratch files. Never write outside `<project-root>`. `<project-root>` is the consumer project root that contains the app lockfile. When the skill is invoked from that root, use the current directory.

The v1 changes ship without a deprecation period, and some of them fail silently (a badge with a slotted number still renders, as a dot). Run the scan even when the app builds.

## Menu

On invocation, present this menu and wait for one choice:

1. **Tag, status label and badge** — `ds-tag` and `ds-badge` get one job each, `ds-status-label` is new (`changes/tag-status-label-badge.md`)
2. **List accordion** — the accordion use case of `ds-item` and `ds-list` is removed, rows become `ds-accordion-list` (`changes/list-accordion.md`)
3. **All** — run item 1, then item 2, one after the other. Each runs its own Scan, Confirm, Rewrite and Report, and appends its own section.

Then follow only the matching file. Stop when it says to stop.

## Scan

Both changes share one scanner. It prints one JSON object `{ total, files: [{ file, findings: [{ line, snippet }] }] }` and does not edit files. It reads HTML, Angular, React and Vue sources and CSS, SCSS and Less files, and skips `node_modules`, build output and `.claude`.

```bash
node <this-skill-directory>/scripts/scan-v1.mjs <project-root> [<path> ...]
```

It lists every finding of both changes together. A change file only acts on the findings that belong to it, as that file lists. Findings carry no label, read the snippet.

## Report file

Every Report step appends one section to `ds-v1-migration-report.md` at `<project-root>`. If the file does not exist, create it with this header:

```markdown
# Helvetia v1 migration report

ds-migrate-to-v1 appends one section per run. Review it together with the diff.
```

After that, only append. Never edit, reorder or delete an earlier section. Take the date from `date +%F`. Each run appends:

```markdown
## <YYYY-MM-DD> <change slug>

### Needs your attention

- `src/a.html:12`: `ds-badge` count moved to `value`, `label` is a TODO.

### Coverage checklist

- [x] 1. <item text>: none found
- [x] 2. <item text>: 2 found, see above

### Files changed

- `src/a.html`: 3 tags rewritten
```

- **Needs your attention** is every line that needs a decision or an action from the consumer, each with file and line. When there is none, write `None.` When unsure, list it.
- **Coverage checklist** has one line per numbered item of the change file's Report step, same number and order. Outcomes: `none found`, `<N> found, see above` or `<N> found, <file>:<line>, ...`, `noted`, `not applicable, <reason>`, or `- [ ] ... not checked, <reason>` (which also goes under Needs your attention).
- **Files changed** has one line per edited file.

In chat, show only the **Needs your attention** lines, or `Nothing needs your attention.`, then one pointer line: `Full coverage checklist written to ds-v1-migration-report.md: <N> items checked, <M> found.` Append `, <K> not checked` when any line is `[ ]`.

## Rules for every rewrite

- Edit each finding yourself and read the whole element when attributes continue past the snippet's first line. Never guess a value: when a value is dynamic (a binding, a variable) or has no target, leave it and report it by file and line.
- The three forms are the same element: HTML and Angular write `ds-badge`, React writes `DsBadge`, `DsTag`, `DsStatusLabel`, `DsCard`, `DsItem`, `DsList`, `DsAccordionList` from `@helvetia-design/react`. Angular standalone components import `DsStatusLabel` and `DsAccordionList` from `@helvetia-design/angular` where the app imports components one by one.
- The DS has no strings of its own. A new accessible text (`label`, `subject`, `badge-label`) gets an empty literal and a `TODO` for the consumer, and every one is reported.
- After the rewrite, run the scanner again. Findings that remain must all be listed in Needs your attention.
