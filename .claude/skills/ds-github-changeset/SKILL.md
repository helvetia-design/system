---
name: ds-github-changeset
description: Create or edit the changeset entry for pending changes using the repo's create-changeset.mjs CLI. Use when the user or a workflow step asks to add, create, update or extend a changeset, or wants their current changes recorded for the changelog. Load it before touching any `.changeset/*.md` file, even to add one line.
---

# ds-github-changeset

Creates or edits the changeset file (`.changeset/*.md`) for the current changes, driving the repo's CLI `scripts/create-changeset.mjs` non-interactively.

**Reader:** an app developer upgrading the design system, scanning the release changelog to answer two questions: _What do I get?_ and _Do I have to change anything?_ They know the component names, not this repo. Every line answers one of those two questions, or it goes.

## Writing the entry

### What goes in

Keep a change only if a consumer will **use it, notice it or have to act on it**:

| Keep                                         | Drop                                                    |
| -------------------------------------------- | ------------------------------------------------------- |
| New prop, event, slot, part, variant, method | Refactors, renamed internals, dead-code removal         |
| Visible change (layout, color, behavior)     | Token/CSS-variable names and exact px or before → after |
| Bug fix a user could have hit                | Test, page-object-internal, story and docs-only changes |
| A11y improvement a user or AT user notices   | Screenshot / re-baseline notes                          |
| Anything they must act on (rename, removal)  | How it was implemented ("moved to the inner element")   |
|                                              | Visual tweaks nobody would report (a few px of spacing) |

If the whole PR is internal (nothing in the Keep column), the changeset is exactly the line `**core**: Internal improvements.` — the release lists it once, however many PRs have it.

### How it reads

- **One line per component, two at most.** Three or more means you are listing implementation steps. A breaking change may use its second line for what the consumer has to do. The release groups all lines of a component into one list item, so the scope is always a single component or area, never `a/b`.
- **The same change in several components is one `core` line** that names them: "**core**: With reduced motion on, modal, drawer and popup fade instead of slide."
- **One sentence, about 15 words.** Front-load the news: start with what's new or fixed, not with the mechanism. No "so that…" clause selling the change — only what changed and what to do.
- **Plain words.** Write it the way you would tell a colleague in the hallway. No "AT", "SSR", "live region", "host", "shadow DOM" unless the reader must act on it.
- **Fixes say what the user saw**, not what was wrong in code: "Notifications no longer read out the close button with every message", not "Moved `aria-atomic` off the host".
- **Renames and removals keep the identifiers** so a consumer can grep for them: old → new, in the same line. Example: "`--carousel-scroll-fade-bg` is renamed to `--carousel-scroll-fade-background`".
- **No "Breaking:" label unless the bump is `major`.**
- End each line with a period.
- **Highlight: `⭐` at the start of the text** (`**card**: ⭐ New …`) repeats the line in the release's Highlights on top of the changelog. Only for a change most consumers will use or must act on: a new component, a headline feature, a breaking rename. At most one per changeset; most changesets have none. It is a proposal: `ds-release-notes` picks the final 3–5 at release time.
- **Migration: `⚠️` at the start of the text** (`**logo**: ⚠️ …`) marks a line the consumer must act on: every breaking change from Step 1, whatever the bump. The release repeats it in a Migration section that humans and upgrade agents read first, so the line itself must say what to do, with the old → new identifiers. A line can carry both: `⭐ ⚠️`. Deprecations get no `⚠️`: nothing breaks yet.

### Examples

```markdown
<!-- ❌ too long, implementation detail, internal names -->

**notification**: New `headingLevel` prop (default `h2`) sets the heading element, and the message is exposed as a `content` part. The status icon now sits at the padding edge with a fixed gap to the text, and the heading's close-button spacing follows the heading font size, so visuals shift slightly and screenshots need re-baselining

<!-- ✅ -->

**core**: ⭐ Notification, toast and snackbar get a `headingLevel` prop to set the heading level; the default stays `h2`.
```

```markdown
<!-- ❌ mechanism -->

**core**: Debounce no longer piles up extra delay after reconnects/prop changes; sets up before first render to avoid a redundant re-render

<!-- ✅ symptom -->

**core**: Inputs with a debounce no longer react later and later after the component reconnects.
```

```markdown
<!-- ❌ vague, nothing to grep for -->

**badge**: Breaking: the variant API changed.

<!-- ✅ what changed, then what to do -->

**badge**: ⚠️ The `variant` prop is renamed to `appearance`; values stay the same.
**badge**: ⚠️ Replace `variant="solid"` with `appearance="solid"`.
```

## Workflow

### Step 1: Understand the change

Read the whole branch, not only uncommitted work — playbooks commit after each gate (or read what the user points to):

```bash
git status --short
git diff --stat main...HEAD
git diff --stat HEAD
```

Never read the full diff — on a real branch it runs to hundreds of KB. Read only the lines that decide the changeset, from the fork point (committed and uncommitted):

```bash
base=$(git merge-base main HEAD)
git diff -U0 $base -- packages/core/src/components.d.ts packages/tokens/tokens/*.json | grep -E '^[-+][^-+]'
git diff -U0 $base -- <changed component .tsx/.scss> | grep -E '^[-+][^-+]' | grep -E '@Prop|@Event|@Method|@slot|@part|<slot|part=|^[-+]\s*--[a-z0-9-]+:'
```

Read more of a file only where those lines leave the change unclear.

**Check for breaking changes first.** Do not trust the PR's intent; look at the diff. Removed or renamed public surface is breaking:

- `packages/core/src/components.d.ts` — props, events, methods (removed, renamed, narrowed type, changed default)
- `<slot name="…">` and `part="…"` in component TSX
- `--*` CSS custom properties consumers can set, and token names in `Base.tokens.json`
- page-object API in `packages/playwright`, exports of the Angular/React wrappers

A deprecation (old name still works, warns) is not breaking.

For each component or area touched, decide:

- **Bump level:**

  | Change                                                                    | Bump                                   |
  | ------------------------------------------------------------------------- | -------------------------------------- |
  | Bug fix: keyboard, focus, hydration, wrong visual                         | `patch`                                |
  | Internal only                                                             | `patch`                                |
  | New prop, event, method, slot, part, variant, component or token          | `minor`                                |
  | Deprecation (old still works)                                             | `minor`                                |
  | Removed or renamed prop, event, method, slot, part, CSS variable or token | breaking                               |
  | Changed default value, event payload or prop type                         | breaking                               |
  | Dropped framework version                                                 | breaking                               |
  | Visual change or token value correction                                   | `patch`; ask if consumers would notice |
  - Breaking is `major`. While the packages are on `0.x`, it ships as `minor`, with the old → new names in the line.
  - Ask the user if the level is ambiguous.
  - One file has one level: the highest among its changes.

- **Scope:** the component (from `packages/core/src/components/**/<name>/`) or the area (`angular`, `react`, `playwright`, `tokens`, `skills`, `deps`, `core`). Scope is only the bold label. It never changes which package is bumped.
- **Lines:** per "Writing the entry" above.

**One changeset file per PR.**

### Step 2: Create or update

**No changeset yet:** run the CLI once, with the first line:

```bash
node scripts/create-changeset.mjs --bump=<patch|minor|major> --scope=<scope> --summary="<line>"
```

Add the other lines by editing the created file, one `**scope**: line` per line, no blank lines between them. Never re-run the CLI for the same PR: that creates a second file.

**Changeset already exists** (a later step, a repair, a review): don't just append. Re-read the whole file against "Writing the entry":

- fold the new change into the matching line;
- drop anything a later change made obsolete;
- raise the bump level if needed.

The file should not grow with every step.

### Step 3: Self-check, then show it

Read the file as the upgrading developer and check:

- [ ] Every line passes the Keep/Drop table.
- [ ] One scope per line, at most two lines per scope, one sentence each.
- [ ] Every breaking change from Step 1 is in the file with old → new identifiers and `⚠️`, and the bump matches.
- [ ] No token names, px values, file paths or mechanism words, except identifiers the consumer must rename.
- [ ] The frontmatter is exactly `'@helvetia-design/core': <level>`.

Then print it for the user:

```bash
cat .changeset/<name>.md
```

Do not stage or commit it.

## Notes

- All `@helvetia-design/*` packages are one fixed version group. The frontmatter is always `'@helvetia-design/core'`, even for changes in `packages/angular`, `packages/playwright` or `packages/skills`. Never add another package to the frontmatter.
- At release, CI (`scripts/format-changelog.mjs`) regroups the lines of all changesets by their exact `**scope**` label — one list item per component — sorted by scope, so every line must make sense on its own and the order in the file does not matter. `**deps**:` changesets go into their own section. `⭐` lines are repeated in Highlights, `⚠️` lines in Migration, both on top.
