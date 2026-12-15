# Conventions — documentation frame: category page, template, header (Phase 3)

The shell every component is built into: its shared category page, its documentation frame cloned
from `🗂️ Template / Category`, the layer names this skill addresses, and the `Header` fields. The
default-variant build reads all of it; every later write to the frame reads "Documentation frame
header" for its standing rule.

## Category pages

Components are grouped onto one shared Figma page per code category, not one page per component.
The category is the folder under `packages/core/src/components/<category>/` (see
`packages/core/CONTEXT.md`'s Usage-Category Taxonomy). The target page name is
**`Core / <Category>`** — Title Case, plural, matching the folder name (`indicators` →
`Core / Indicators`). The category copy for each page's `Category Header` comes from this table —
never invent it:

| Category (folder) | Page name           | Title      | Lead                                                                                   |
| ----------------- | ------------------- | ---------- | -------------------------------------------------------------------------------------- |
| `indicators`      | `Core / Indicators` | Indicators | Indicators communicate status, progress, or emphasis to the user.                      |
| `actions`         | `Core / Actions`    | Actions    | Actions let users trigger a task, submission, or navigation with a single interaction. |
| `forms`           | `Core / Forms`      | Forms      | Forms collect, validate, and submit user input across a range of field types.          |
| `media`           | `Core / Media`      | Media      | Media displays brand, imagery, and iconography consistently across the product.        |
| `navigation`      | `Core / Navigation` | Navigation | Navigation helps users move between and orient themselves within views.                |
| `overlays`        | `Core / Overlays`   | Overlays   | Overlays surface contextual content above the page without losing the user's place.    |
| `structure`       | `Core / Structure`  | Structure  | Structure organizes and arranges content into a clear, consistent layout.              |

**One documentation frame per documentation owner**, never per sub-component or per inverted set:
every sub-component set and every `…Inverted` set is an extra stack in the owner's `Sets`
(`conventions/families.md` §7,
[ADR-0036](../../../../docs/adr/0036-figma-doc-unit-follows-storybook-page.md)). **Never lock any
node** this skill builds.

**All styling comes from the template page `🗂️ Template / Category`.** Never hand-build the shell
and never write layout, spacing, colour or font values in this skill — clone, then change only
what's listed below.

1. Find the template page by exact name. **Hard stop** if it's missing.
2. Search `figma.root.children` for a page named exactly `Core / <Category>`.
   - **Not found → clone the whole template page** (`templatePage.clone()`), rename it
     `Core / <Category>`, and override `Category Header`'s `component` and `lead` text from the
     category-copy table above. Never invent copy; if the category is missing
     from the table, **hard stop** and ask for title/lead text.
   - **Found → reuse it.** Clone only the template's `Component Documentation` frame and move it
     into the existing page's `Documentation Frames` row, **appended last** (`framesRow.appendChild`) — never inserted at a sorted position, never repositioning a sibling component's frame (clone from the template every time,
     never from a sibling component, so styling can't drift).
3. In the cloned page/frame, keep `Component Documentation` as this component's frame: rename it
   `<Component> Documentation` (the template holds only this one frame since 18.11.2026), and leave
   `body`'s placeholder content for Phases 6–8 (the Variations placeholder is filled by the fan-out, `PHASE-3-BUILD-SET.md` → "Variations").
4. Fill the header, per [Documentation frame header](#documentation-frame-header).

**Layer-name contract.** This skill addresses the template by these layer names only. If any is
missing, **hard stop** and report which — never fall back to hand-building.

| Where               | Layer names touched                                                                                                                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page                | `Category Frame` › `Category Header` (`component`, `lead`) › `Documentation Frames`                                                                                                                 |
| Documentation frame | `Component Documentation` › `Header`, `body` › `Documentation` › 4 `Section` placeholders (`Title` `kind` = `copy-me`, `anatomy`, `measurements`, `variations`), `body` › `Component Sets` › `Sets` |
| Variations          | `kind=variations` `Section` › nested `Preview` › `variations-set` (`title`, `entries` › `entry` (`Component`, `caption`))                                                                           |
| Sets stack          | `Sets` › `Primary` (`sub-label`, `Labeled Set` › `Row Labels` › `lane-<axis>` › `bracket-<n>`, `Column + Box` › `Column Labels`, set, `Grid` › `divider-row-<n>` / `divider-col-<n>`)               |
| `Header`            | `kicker`, `title` › `component`, `review-status`, `body` › `lead`, `meta` › `row` (`label`/`value`)                                                                                                 |
| `Header` links      | `links` › `link-row-storybook` / `link-row-toky` / `link-row-github` › `link-storybook`, `link-toky`, `link-github`                                                                                 |

## Documentation frame header

Override text on the cloned `Header` instance by finding each node by name and setting
`.characters` (load the node's current fonts first). Never edit the `Header` master or detach the
instance.

| Layer           | Value                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `kicker`        | `Core / <Category>` — breadcrumb only, no component name                                                                               |
| `component`     | Component name (e.g. `Badge`)                                                                                                          |
| `review-status` | **Always `status=review`**, swapped via `swapComponent()` — never `status=approved`                                                    |
| `lead`          | The component's JSDoc lead paragraph                                                                                                   |
| `meta` rows     | Value of the `VERSION` row → `v<core package version>`; `LAST UPDATED` row → `DD.MM.YYYY` today. Labels never change.                  |
| `link-*` text   | Text stays (`View in Storybook ↗` etc.); set a hyperlink on each via `setRangeHyperlink(0, characters.length, { type: 'URL', value })` |

Link URLs (all mechanically derivable — none may ship blank):

- **Storybook** → `https://helvetia-design.vercel.app/?path=/docs/<storyId>`, where `<storyId>` is
  `<NAME>_DOC_CONFIG.tabs[0].storyId` from
  `apps/storybook/src/components/<category>/<name>/<name>.doc-config.ts` — read it, never derive
  it from the name. If `doc-config.ts` doesn't exist, **hard stop** and ask.
- **Toky** → `https://helvetia-toky.vercel.app?filter=<token segment>` — the component's token-path segment, lowercased (e.g. `🧩 Component/ProgressBar/*` → `progressbar`)
- **GitHub** → `https://github.com/helvetia-design/system/tree/main/packages/core/src/components/<category>/<name>`

**Standing rule — applies to every write to a component's frame, not only the first build:**
reset `review-status` to `status=review`, re-read the version and today's date, and recompute and
re-set all three hyperlinks, unconditionally, even if they look correct. A human may have set
`status=approved` on an earlier version; any further skill edit invalidates that approval.
