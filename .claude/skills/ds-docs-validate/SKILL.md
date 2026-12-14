---
name: ds-docs-validate
description: Verify docs match the source and build — props/events/slots exist, examples work, storyIds resolve, pages render. Use after changing any Storybook page, story or guide.
---

# ds-docs-validate

Prove the documentation is true and that it builds.

Documentation fails differently from code: a wrong page builds perfectly and ships. So
accuracy is checked by reading, and the build only catches the rest.

**Never report a page as correct without naming the source you checked it against.**

## Review mode

Loaded by the `reviewer` agent (a `review: docs` step): run Phase 1 and Phase 2 only, by reading
the files. Report, never fix; no build, no lint, no browser. Write the findings to the file the
dispatch names, nothing else. Phase 3 and Phase 4 are the main session's — list them under "not
verified".

## Phase 1: Technical accuracy

This is the part no command covers. For each page changed:

- **Every prop, event, method, slot and part named in prose exists** in the component's
  `.tsx`. Read it — do not trust the previous version of the page.
- **Every code example runs against the current API.** No removed props, no renamed events,
  no `ds-` tag that doesn't exist. An example is a promise.
- **No hand-written API table** where a block (`ComponentLead`, `ComponentPublicMethods`,
  `ComponentParts`, `ComponentCssVariables`, `ComponentPageObject`) should be binding to
  `components.json`. A hand-written table is a future lie.
- **Accessibility claims come from `ds-a11y-verify`'s verified criteria**, never from the page
  author. If no verification exists, the page says what is unverified.

## Phase 2: Wiring

- Every `doc-config.ts` storyId resolves to an exported story.
- Every MDX meta title is a **string literal** — a computed title breaks Storybook's indexer.
- Every story the pages reference still exists under that export name.
- Imports are limited to blocks actually used.
- The `doc-config.ts` `color` is `purple` (`ds-docs-component` rule). Report other values on
  the pages you touched as a finding; don't sweep untouched components.

## Phase 3: Build data and static checks

```bash
node scripts/build-docs.mjs --serve > /tmp/build-docs.log 2>&1; tail -5 /tmp/build-docs.log
(cd apps/storybook && npx eslint <changed .ts/.tsx files, relative to apps/storybook>)
pnpm exec cspell --no-progress --no-must-find-files <changed .mdx/.md/.ts files>
```

`--serve` is the data-only mode: it writes `apps/storybook/.storybook/story-paths.json`, copies
`components.json`, `tags.json`, `brand-icons.json`, `icons.json`, `maps.json` and the CSS docs
into `apps/storybook/src/assets/data/`, copies styles, tokens CSS, fonts, icons and the core
`www/build` into `apps/storybook/public/`, and writes `public/llms.txt` / `llms-full.txt`. It
skips the contributors fetch, the zip archives and the Storybook build. Never run it without
`--serve`, and never `pnpm docs:preview`.

`components.json` is copied from `packages/core/docs/components.json`, which only a non-dev core
build writes — the dev server does not. A block that renders empty after a prop or JSDoc change
may be reading the last build's data; an empty `ComponentParts` on current data usually means
missing JSDoc in the component, which is a finding for the build step, not a documentation bug.

Then revert the tracked files the script rewrote: `ds-rules.md` → Every run → **Revert build
drift** (`components.json`, `brand-icons.json`, `tags.json`, `.storybook/story-paths.json`;
keep `story-paths.json` when an MDX file was added, moved or retitled).

## Phase 4: Render

A page that builds can still be broken. Render only on a Storybook dev server that is already
up (`curl -sf localhost:6006 >/dev/null`); never start one. None up → Phase 4 is not verified,
say so. For anything changed, open it and confirm:

- The page renders, and every canvas on it renders.
- Controls appear and are wired to args — a story with hardcoded template attributes shows
  controls that do nothing.
- Both the `🧩` web-component and `🌍` HTML/CSS variants render, where the component has both.

A story that throws takes down the page that embeds it, so a green build is not sufficient
evidence.

## Report

- Pages checked, and the source file each claim was verified against
- Commands run, with outcome
- Inaccuracies found, and fixed (main session only)
- Findings belonging to another owner — missing JSDoc, a wrong token, an unverified a11y
  claim — raised, not fixed here
- What was not verified, and why
