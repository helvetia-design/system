# DS rules

Rules every playbook (`.claude/skills/<playbook>/`) and `ds-*` skill holds to. A playbook says
what to do in which order; a skill says how; this file says what must stay true throughout.
Decision record: `docs/adr/0054-playbook-driven-ds-team.md`.

## Playbooks

A playbook is a skill under 80 lines that names skills and never restates them. How every
playbook runs lives once in `docs/agents/playbook-run.md`, injected into each by
`` !`cat …` `` (hence `allowed-tools: Bash(cat:*)`); its description starts with "Use …" (when),
then the pipeline. `board.test.mjs` checks all of this, and that every named skill exists and no
note names a step by number. Its
`## Steps` list is the single source for the model and the status board:

```text
### <Phase>
N. [review: | isolate: | gate: ]<label>[ — `<skill>`][ · if: <condition>]     ∥ joins parallel items
```

**Four phases, few steps.** Long playbooks group their steps under `### Plan`, `### Build`,
`### Review`, `### Ship` (Anthropic's explore → plan → code → commit; Spec Kit and Superpowers
work the same way). A step earns its place only if it has its own input or a human decision:
work that the step before needs to render right is part of that step (a missing token belongs
to implement), independent work is one parallel step (all reviews in one fan-out; PR and reply
in one ship step), and docs come after the repair so they show the
repaired behavior. Two gates in a row are one gate.

- A plain step runs in the main session.
- **`review:`** → the `reviewer` agent, read-only, for independence from the author. The
  dispatch holds the component, paths, one skill and the findings file — never a summary of what
  was built or why. Findings are verified before acting (`ds-component-modify`).
  `review: spec` runs `ds-spec-review` (the change against the brief, plan, ADR or issue);
  `review: code` in `ds-review-pr` runs both axes of `mattpocock-skills:code-review` inline (a
  reviewer has no sub-agents).
- **`isolate:`** → `general-purpose` with the named skill and `model: "sonnet"`, for measured context bloat only
  (Figma builds, the browser scout). A main step that keeps ending above ~100k context earns
  `isolate:` — from board data, not upfront.
- **`gate:`** → stop for the human. Every gate is a resume point, and the only place a run
  stops: between other steps the turn goes on, no "shall I continue?". The board's `Stop` hook
  blocks the end of a turn until the next gate. To ask the human mid-step:
  `board.mjs set <n> human "<question>"`, then stop; after the answer, `set <n> working`.
- **Context checkpoint.** Every call re-reads the whole context, so a run at 300k costs three
  times one at 100k for the same work. When `start` or `next` finds the session above 150k
  (`CLEAR_AT`), or above 100k where a new phase starts (`CLEAR_AT_PHASE`), it prints
  `context …k at a checkpoint` and leaves the next step unstarted: end the turn
  and tell the human `/clear`, then `/<playbook> resume <component>`. The handoff files carry
  the run (`## Handoff files`); write down anything the next step needs before you stop.
  Research, a spike or planning before a playbook: let `start` decide, never carry it in.

**Kickoff banner.** The first output after the playbook skill loads, before `board.mjs start`
or any other tool call, is the plan as rendered markdown in its own message, so the UI shows it
instead of folding it into a tool group — and the turn goes on. A heading with the playbook's
icon, name and component, then the `## Steps` list as a numbered list, one item per step, in the
board's notation: 🔍 review, 📦 isolate, ⛔ gate, no mark for a main step; the skill in
backticks, the `if:` kept, parallel items joined by ∥. Steps already decided (an `if:` that
cannot hold, a Figma resume) are struck through. No code block: box borders break on emoji widths.

The board (`scripts/playbook-board/`) follows by hooks: loading a step's skill starts it, a
dispatch whose `description` starts with the step label starts a review or isolate item. The
rest by hand: `board.mjs next` (steps without a skill, gates), `set <n>[.<i>] skipped "<why>"`
(a range or a phase too: `set 1-4 skipped "plan exists"`, `set phase:Plan skipped "…"`), `resume <component>` after `/clear`.

## Naming skills

Every repo skill starts with `ds-`, so it sorts together and never collides with a plugin
skill. The number of parts says what it is:

- **Playbook** — `ds-<action>`: spans domains, so it names none (`ds-fix`, `ds-new`,
  `ds-review-pr`). The folder is the slash command.
- **Skill** — `ds-<domain>-<action>`: the domain first, then what it does (`ds-a11y-plan`,
  `ds-tokens-audit`, `ds-figma-build`).

Domains: `component`, `a11y`, `tokens`, `test`, `docs`, `figma`, `github`, `ci`, `design`.
Actions reuse the existing verbs — `plan`, `implement`, `modify`, `validate`, `audit`, `test`,
`manage`, `review`, `build`, `check`. A new skill that would only run right after another one becomes a
section of it, not a skill of its own.

## Every run

- **Changes stay unstaged until a gate is approved.** A playbook commits only right after the
  human approves a gate (`playbook-run.md`, the **Commit after the approval** rule). No push or merge —
  the harness denies a push. Outside a playbook the human reviews and commits.
- **Evidence or it didn't happen.** "Tests pass" without the output is not a result. A check
  that didn't run is named, with the reason.
- **Never weaken, skip, `.only` or delete a test to make a suite pass.** A failing test is a
  result. (Removing an API removes its tests — the `ds-remove` playbook names each one.)
- **Batch tool calls.** Each call re-reads the whole context. Chain related commands in one
  Bash call (`a && b; c`), read only the lines you need (`sed -n`, `graphify`), and send
  independent calls in one message.
- **One dev server per run.** A playbook that tests, measures or renders starts it once, right
  after `board.mjs start`: `pnpm start:test` in the background with the longest timeout
  (`timeout: 7200000`; the default stops it after 30 minutes) (port 4000, `DS_PORT` overrides; another worktree's server is never stopped; Stencil watch build
  with the SSR test bundle, no browser window). Skills never start or stop it; no server means
  `BLOCKED` (`play:component` exits 3). Stop it when the run ends.
- **Two Playwright commands, nothing else.** `pnpm play:component <name> ["<test name>"]
[--suite component|a11y|ssr]` — one component, that suite's projects, all cores, line
  reporter, 4-minute cap. It waits by itself until the dev server has rebuilt the last edit
  (exit 4: the build failed, errors printed) and queues behind another run in the same
  checkout. `pnpm play:rebuild …` is for a server that does not watch. No `play:file`,
  `play:components`, `play:a11y`, own builds or polling loops.
- **One test while iterating, the whole file once.** Filter to the test you work on; run the
  component's whole file once before reporting, one suite per call, only the suites the change
  can affect. The cross-cutting pass is `ds-component-validate`, once. Pipe long output to a
  file and read the tail.
- **Visual baselines are approved by a human.** The visual projects exist locally only behind
  `DS_PLAY_VISUAL=1`, which only `play:visual` / `play:update` set — never run either. A visual
  diff is CI's to report; new baselines come from `/ds-test-screenshots`, or from the human's
  Approve in `ds-ci-fix`. Check the look in a
  browser on the dev server.
- **Fresh styles before tests.** `pnpm styles` when a CSS-only component or any SCSS in
  `packages/styles` changed; the core build is the dev server's.
- **Known-broken is documented, not discovered.** Before investigating a failing suite, read
  `packages/playwright/CONTEXT.md` → Accessibility Testing and `packages/core/CONTEXT.md` →
  Testing Requirements.
- **Revert build drift.** `scripts/build-docs.mjs` rewrites the tracked
  `apps/storybook/src/assets/data/components.json`, `brand-icons.json`, `tags.json` and
  `apps/storybook/.storybook/story-paths.json`: revert them unless the public API changed (or, for
  `story-paths.json`, an MDX page was added, moved or retitled), then keep and say so. `packages/core/src/components.d.ts` is regenerated
  by every Stencil build: keep its diff when it follows a changed prop, event, slot, `@part` or
  JSDoc lead, revert it otherwise.
- **Stop what you start.** Kill any dev server or background process you started.
- **Source beats docs.** Where `CONTEXT.md`, an ADR or a page disagrees with the code, the code
  wins and the doc gets fixed. Every claim about a component is backed by a file you read.
- **One run, one changeset**, written at the playbook's changeset step through `ds-github-changeset`
  — never earlier, never by hand. It covers every package the run touched.
- **Batch findings, then fix once.** Collect every finding (plan, audits, reviews, code review)
  before repairing; tests and docs follow the last fix, once. A fix between rounds makes every
  test and doc written in between stale. Every repair pass ends with the fixed check:
  `pnpm play:component <name>` (plus `--suite a11y` / `--suite ssr` when touched) and
  `pnpm --filter @helvetia-design/core exec tsc --noEmit -p tsconfig.lib.json`.
- **Skip by rule, and say so.** Layout-only CSS (no color, interaction or semantics) skips a11y
  tests and audit; no token change skips tokens.
  `board.mjs set <n> skipped "<why>"`.
- **Out-of-scope findings become issues at the plan gate** (`ds-github-issue`, posted on the
  human's OK) — plans are gitignored and overwritten, so a defect only there is lost.
- **One playbook per session.** When it ends or another starts, suggest a fresh session; files
  carry the state.

## Composition markup

Recipes, stories, `visual.html`, scout briefs: no CSS utility classes (`m-*`, `p-*`, `bg-*`,
`flex`…). Columns are `ds-grid` / `ds-col` with its modifiers (`is-one-quarter`,
`tablet:is-half`, `gap-md`); spacing and alignment from `ds-stack` / `ds-content` props. Where a
layout component has a CSS-class version (its 🌍 HTML story), use the class on a semantic
element (`<section class="ds-stack has-space-lg">`). Nothing fits → a component or token gap,
never a utility class.

## Which skill writes what

| Files                                                                                                     | Written through                                             |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `packages/core/src/components/**`, `test/*.visual.html`, `*.style.html`                                   | `ds-component-implement`, `ds-component-modify`             |
| `.spec.ts`, `.component.play.ts`, `packages/playwright/src/lib/components/<name>.po.ts` (test-first)      | same                                                        |
| `.variants.ts`, `.visual.play.ts`, `.ssr.play.ts`, framework integration tests, shared Playwright helpers | `ds-test-visual`                                            |
| `.a11y.play.ts` — axe, keyboard, focus, ARIA state                                                        | `ds-a11y-test`                                              |
| `packages/tokens/tokens/*.json`, token references in SCSS                                                 | `ds-tokens-manage`, `ds-tokens-brand`                       |
| React `wrappers.ts` + `wrappers.server.ts`, Angular value accessors, barrels                              | `ds-component-wrappers`                                     |
| `apps/storybook/src/**`                                                                                   | `ds-docs-component`, `ds-docs-stories`, `ds-docs-guides`    |
| Figma file, `<name>.figma.md`, `<name>.figma-validation.md`                                               | `ds-figma-*`                                                |
| `docs/plans/github/**` drafts → GitHub after a gate                                                       | `ds-github-issue`, `ds-github-reply`, `ds-github-pr`        |
| `docs/adr/**`, package and component `CONTEXT.md`                                                         | the build step whose plan lists them                        |
| `docs/adr/NNNN-*.md` with `Status: Proposed`, `Kind: design`                                              | `ds-design-research`; the build step flips it to `Accepted` |

Never hand-edited: `components.d.ts`, Angular `generated/*`, `apps/storybook/.storybook/story-paths.json`,
`packages/tokens/dist/`. `packages/core/src/index.ts` needs an entry only for a public interface
type the plan names.

**Tokens only through `ds-tokens-manage`.** A build step that needs a missing token references
the name it should have — no fallback, nothing hardcoded — and the tokens step creates it. An
unresolved `var()` is the right intermediate state; a literal is not.

## Tests

- **Behavior tests are test-first**: one `mattpocock-skills:tdd` red → green cycle per seam in
  the plan's `## Test seams`; the first is "renders with defaults". No test at an unlisted seam;
  a missing seam is a question. Refactoring happens in repair, not in the loop. Seams come in
  groups; a behavior test file stays at about 40 tests (a full-file run of about a minute) —
  more seams, one file per group (`test/<name>.<group>.component.play.ts`).
- **The test/a11y split is by file.** WCAG work (axe, keyboard map, focus, ARIA transitions)
  goes in `.a11y.play.ts`; behavior, events and props in `.component.play.ts`. Fifteen shipped
  components still keep keyboard tests in `.component.play.ts`; leave them.
- **Core suites mount through the Page Object.** A direct DOM query or a missing locator is a
  coverage finding.
- **A test that cannot fail is not a test.** Cover every reachable state — each enum value,
  disabled, invalid, loading, empty. Deterministic: no arbitrary waits, no unsettled animation
  in a screenshot. Assertions come from the plan, not the implementation.
- **Touch** (phones and tablets are first-class; Playwright emulation only):

  | Part                                                        | Where                                         |
  | ----------------------------------------------------------- | --------------------------------------------- |
  | Tap works, nothing hover-only, gestures have an alternative | `@touch` TDD seams from the plan's `## Touch` |
  | Target size ≥ 24×24 px (2.5.8)                              | `expectMinTargetSize()` in `.a11y.play.ts`    |
  | Layout on phone + tablet                                    | the `📱 Mobile Chrome` visual project         |

- **Framework integration tests** — every form component, and any component whose events or
  wrappers change. Model: `select-demo` + `e2e/select.spec.ts`; the `ds-phone-input` test in
  React `app.spec.ts`.

  | App                        | Files                                                                                      | Proves                                                                                |
  | -------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
  | `apps/integration-angular` | `src/app/<name>-demo/**`, its entry in `src/app/app.ts` + `app.html`, `e2e/<name>.spec.ts` | `ngModel` and reactive form: initial, change, `setValue`, disabled, touched + invalid |
  | `apps/integration-react`   | the component's block in `src/Root.tsx`, its tests in `e2e/app.spec.ts`                    | renders without console errors, event updates React state                             |

  Run: `pnpm --filter integration-angular play:run e2e/<name>.spec.ts`;
  `pnpm --filter integration-react build && pnpm --filter integration-react play:run`.

## Principles by domain

**Architecture** — reuse over duplication; HTML → CSS → JavaScript; composition over
inheritance; existing patterns over new ones; framework independence and backward
compatibility. A behavior deviation from the approved plan is a question before it is code.

**Components** — the smallest change that fully solves the task; match the surrounding code;
native browser capabilities first; no new dependency without approval; no undocumented public
API change; remove only what your change orphaned.

**Accessibility** — WCAG 2.2 AA is mandatory. Native over ARIA; follow the APG pattern rather
than inventing keyboard behavior; keyboard parity with pointer; holds in every color, state,
breakpoint and inverted rendering. Axe here is tagged through `wcag22aa`: it checks 2.5.8 on the
states a test reaches; 2.4.11 and 2.5.7 always need a manual check. "Axe-clean" and "WCAG 2.2 AA conformant" are different
claims; never claim conformance beyond what was verified.

**Tokens** — component layer or nothing: a component references `--ds-<component>-*`, never a
Global, Alias or Device token directly, never another component's token. Names follow the
anatomy convention (component, element, property, variant, state). Figma-bindable is the test.
No speculative scales. A removed or renamed token is a breaking change; every token change is a
visual change until proven otherwise.

**Docs** — every page answers what is this, which option do I pick, or how do I integrate it.
Bind, don't retype: API tables come from `components.json`. Examples are promises. Both sides of
the guidance: when to use, and what to use instead. Match the `tag` pages and their voice.
Say **brand mode**, not theme. Stories and Playwright fixtures are separate artifacts — never
reshape one for the other.

**Figma** — code is the source, Figma the mirror. Never invent a value: every value binds to a
variable, or it is a hard stop. Reuse masters and variables, never detach or fork. The family is
the unit. Approval in Figma is the human's — stop at every checkpoint (in a dispatched run:
`ds-figma-build` → Isolated run). Resolve variable ids
locally (`scripts/figma-sync/lib/css-token-lookup.mjs`), never by listing Figma's variables;
screenshot one node at a time, only when the visual is the question. State and keys live in
`<name>.figma.md`. No Code Connect. A nested child needs its own `<child>.figma.md` with a key.

**GitHub** — nothing posts without the human's OK at a gate. Pick the voice from the reader:
**consumer** (plain words, workaround, fixed-in version, a snippet over a sentence, no internals)
or **contributor** (`file:line`, root cause, testable acceptance criteria). Facts come from the
diff, plan, changeset and issue; a gap is a `<!-- TODO -->`. `Closes #N` links PR and issue.
Closing issues and PRs is the human's.

## Handoff files

Files, never prose, carry a run — that is what makes a gate a resume point.

| File                                            | Written by                               | Read first by                               |
| ----------------------------------------------- | ---------------------------------------- | ------------------------------------------- |
| `docs/plans/components/<c>-brief.md`            | grilling step, or `ds-component-scout`   | every later step — `## Gate decisions` wins |
| `docs/plans/scout/<name>/`                      | `ds-component-scout`                     | plan, a11y plan, tokens, Figma              |
| `docs/plans/components/<c>-plan.md`             | `ds-component-plan`                      | build, tests, docs                          |
| `docs/plans/components/<c>-a11y-plan.md`        | `ds-a11y-plan`                           | build, tests                                |
| `docs/plans/components/<c>-figma-plan.md`       | `ds-figma-plan`                          | Figma steps                                 |
| `docs/plans/components/<c>-review-<skill>.md`   | the `reviewer` agent                     | repair                                      |
| `docs/plans/components/<family>.token-check.md` | `ds-tokens-audit`                        | `ds-tokens-manage`, planning                |
| `<name>.figma.md`, `<name>.figma-validation.md` | `ds-figma-*`                             | Figma steps, the next family nesting it     |
| `docs/plans/github/*.md`                        | `ds-github-*`                            | the human at a gate                         |
| `docs/plans/components/<c>-research.md`         | `ds-design-research`                     | `grilling`, then `ds-feature` / `ds-new`    |
| `docs/plans/components/<c>-material-gap.md`     | `ds-component-material-gap`              | `grilling` — its verdicts go to the brief   |
| `docs/component-status.md` (one cell per run)   | Figma steps, `ds-component-material-gap` | the human                                   |

Read order is brief → plan → a11y plan; the brief wins. **`docs/plans/components/` is
gitignored** — a plan is a handoff, never cleaned up, overwritten by the next run, never cited
from source. What must outlive the run goes in `CONTEXT.md` or an ADR, named in the plan's file
list. Every ADR carries `Kind: architecture | design | process`; design decisions are ADRs too,
not a separate record. `docs/plans/` itself stays tracked for cross-component project plans.

## External references

Angular Material answers _what it must do_ — interface, features, a11y, never visuals (ADR 0040);
shadcn/ui answers _what it looks like_; Swiss Post, Porsche and Ionic answer _how_ (Stencil
mechanics, a11y contracts, SSR, wrappers — never their look); Ionic also answers how it behaves
on touch. Every plan carries a `## References` table, a Stencil-mechanism fix names what the
three do.
Popups open as a bottom drawer on touch viewports (ADR 0041). Precedence and take/never-take
lists: `ds-component-plan` → REFERENCE.md → External references.
