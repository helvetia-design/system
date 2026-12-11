---
name: ds-triage
description: Triage playbook — decide labels and draft replies for issues labelled needs-triage, gate, then post. Use to triage the backlog or named issues.
argument-hint: <issue numbers, or empty for the whole needs-triage backlog>
---

# ds-triage

Run this playbook in the main session for: $ARGUMENTS (empty = every `🔍 needs-triage` issue).
No component: the board's name is `backlog`, or the issue numbers (`issues-12-15`). The
`## Steps` list is also the status board.

## Run it

1. `node scripts/fellowship-board/board.mjs start ds-triage <backlog|issues-…>` — prints the steps.
2. Work the steps in order. A step whose skill you load moves on the board by itself; a step
   with no skill or a gate: `board.mjs next`.
3. At the `gate:` stop and wait for the human.

## Steps

1. decide
2. reply drafts — `ds-github-reply`
3. gate: approve the triage plan and replies
4. post

## Notes

- **Step 1** writes `docs/plans/github/triage-<date>.md`, one row per issue. Verify every
  reported defect in the source before deciding; a report is not evidence.
- **Step 2** writes one draft per issue under `docs/plans/github/` — the triage plan links each.
- **Gate 3**: show the plan path; the human edits rows or drafts, or drops issues. Post only
  the approved rows.
- **Step 4** is "Post" below: labels, then comments. Never close an issue — end
  with the list the human should close (duplicates, won't-do).
- A ready issue that needs work is a new run (`ds-fix`, `ds-feature`, …), never part of this one.

## Decide and post

Label vocabulary and states: `docs/agents/triage-labels.md`. Readiness bar:
`docs/agents/definition-of-ready.md`. Read both first.

### Draft

1. **List:** `gh issue list --label "🔍 needs-triage" --json number,title,author,labels` (or the
   numbers the caller names).
2. **Per issue**, read it (`gh issue view <N> --comments`) and verify against the source — a
   reported defect is checked with `Grep` in the component, not taken on trust. Then decide:

   | Decision             | State (`triage-labels.md`)            | Reply (`ds-github-reply`) |
   | -------------------- | ------------------------------------- | ------------------------- |
   | Duplicate            | duplicate label — the human closes it | `duplicate`               |
   | Missing info         | `needs-info`                          | `needs-info`              |
   | Ready, AFK-able      | `ready-for-agent` + type + priority   | `triaged`                 |
   | Ready, needs a human | `ready-for-human` + type + priority   | `triaged`                 |
   | Won't do             | `wontfix` — a maintainer's decision   | `wontfix`                 |

   Label names are the mapped ones in `triage-labels.md`; type and priority labels come from
   `gh label list`. `needs-triage` comes off in every case except a first `needs-info` round.
   Ready means every applicable Definition of Ready box is checked — post that checklist with
   the `triaged` reply. Critical priority = prod blocked, no workaround.

3. **Write one plan** `docs/plans/github/triage-<date>.md` — one row per issue: number, title,
   decision, label diff (`+🤖 ready-for-agent −🔍 needs-triage`), reply draft path, one-line reason.
   Write the reply drafts with `ds-github-reply` (call the `Skill` tool).

### Post

```bash
gh issue edit <N> --add-label "<l>" --remove-label "🔍 needs-triage"
gh issue comment <N> --body-file docs/plans/github/reply-<N>-<type>.md
```

Report which issues the human should close.
