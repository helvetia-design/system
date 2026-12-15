---
name: ds-spec-review
description: Use in a playbook's `review: spec` step — checks a change against its brief, plan, ADR or issue (missing, wrong, unasked-for). Report only.
---

# ds-spec-review

Does the change do what was asked, all of it, and nothing else? The Spec axis of
`mattpocock-skills:code-review`, sized for one `reviewer` agent: no sub-agents, no standards
pass (lint and the other `review:` steps cover standards).

## Input

The dispatch names the component, the changed paths and the spec sources. Spec sources, in this
order of authority: the brief's `## Gate decisions`, the plan(s), the ADR, the issue
(`gh issue view <N>`). A source the dispatch does not name but the component's
`docs/plans/components/<name>-*.md` holds counts too.

A `### Material` list under the brief's `## Gate decisions` (ADR 0040): every `adopt` line is a
requirement — the feature built and tested, an adopted example present as a `visual.html`
section. A `later` or `never` line found built in the diff is scope creep.

## Review

1. Read the spec sources. List every requirement as one line: behavior, API, a11y, touch, docs.
2. Read the change: `git diff main...HEAD -- <paths>` plus `git diff -- <paths>` (uncommitted).
   Read a whole file only where a hunk needs its context.
3. Per requirement: implemented, partial, missing, or implemented wrong. Then the reverse: every
   behavior in the diff that no requirement asked for (scope creep).
4. Write the findings file the dispatch names (default
   `docs/plans/components/<name>-review-spec.md`).

Each finding: `file:line` · severity (critical / major / minor) · the spec line it quotes · what
is missing or wrong · the fix in one line. A requirement that is met gets no line. No spec
source found → write that one line and stop.
