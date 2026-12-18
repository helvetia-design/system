---
name: ds-apl-transform
description: Use when an App Pattern Library (APL) component moves into the DS and its Jira ticket needs the plan. Map every APL input to exists, new or out of scope, decide, then rewrite the ticket; nothing is built.
argument-hint: <apl demo page url or component> [jira key] [hint: ds components that cover it]
allowed-tools: Bash(cat:*)
---

# ds-apl-transform

Run this playbook in the main session for: $ARGUMENTS. **Nothing is built**: the run ends with
the Jira ticket holding the approved plan. To build it, run `ds-feature` with the ticket. The
`## Steps` list is also the status board.

## Run it

`node scripts/playbook-board/board.mjs start ds-apl-transform <apl-slug>` prints the steps. No dev
server.

!`cat "${CLAUDE_PROJECT_DIR}/docs/agents/playbook-run.md"`

## Steps

### Plan

1. find the ticket
2. gate: which ticket
3. gap — `ds-apl-gap`
4. gate: decide every row and the names of the new API
5. ticket draft
6. gate: approve the ticket draft

### Ship

7. update the ticket

## Notes

- **find the ticket**: with a Jira key, `board.mjs set 1-2 skipped "key given"`. Without one,
  `searchJiraIssuesUsingJql`: `project = GROUPTEHDS AND (text ~ "\"<apl-url>\"" OR summary ~
"<apl-name>")`. The full-text index tokenizes URLs, so the name match is the safer one.
- **Gate which ticket**: list every hit (key, title, status, URL), even a single one, and ask
  which to use, or create a new one. Never pick a hit on your own: a wrong one gets its
  description rewritten.
- **Hints** in the launch notes ("pill variant → ds-segmented-control") go to **gap**, which
  checks them and finds the rest: one APL component can map to several DS components.
- **Read the ticket first.** With a Jira key, read it before **gap** (`getJiraIssue`,
  `view: "evidence"`): its description holds the APL link, related tickets and extra asks, and
  every one of them becomes a row or a reference.
- **Gate decide every row**: `mattpocock-skills:grilling`, scoped to the draft's rows. Ask
  first which DS component covers which APL variant, when more than one does or a hint did not
  hold. Put each proposed status to the human; rows that stand or fall together share one
  question. Ask about every 🆕 name. Settled answers go straight into the draft.
- **ticket draft**: update `docs/plans/components/<name>-apl-gap.md` with the decisions, in the
  format of `.claude/skills/ds-apl-gap/TICKET.md`. Show it in full, then ask: replace the
  description or add a comment, and are follow-up tickets wanted (default: none, the rows stay
  out of scope).
- **Gate approve the ticket draft**: nothing goes to Jira before this approval. Jira is outward
  facing; a description you replace is gone.
- **update the ticket** with the Atlassian MCP. Get the `cloudId` once
  (`getAccessibleAtlassianResources`). Edit by field **id**, not by name: the site shows German
  field names and rejects `description` as a name.
  - Description: `editJiraIssue` with `fields: [{ id: "description", value: <draft> }]`. Carry
    over every link the old description held, under **References**.
  - Screenshots: `uploadAttachmentToJiraIssue` (`executeWrite`) per image with its absolute
    path, run the returned `uploadCommand`, keep `data.id` and the collection; skip phase 2.
    Then write the description as HTML (`contentFormat: "html"`, guide:
    `getContentFormatGuide`): the screenshot table holds one `<figure data-type="media-single">`
    per cell, `data-width="100" data-width-type="percentage"`, `data-link-href` to its page. Read
    the issue back: a media `data-id` with an empty collection is expected.
  - Title and labels: `{ id: "summary" }` and `{ id: "labels" }`, as TICKET.md says.
  - Related tickets: `createJiraIssueLink` (`executeWrite`), `linkType: "Relates"`.
  - New ticket, chosen at **which ticket**: `createJiraIssue` in `GROUPTEHDS`, issue type Story.
  - Follow-up tickets only when the human asked for them at the draft.
  - Status last: `transitionJiraIssue` with `targetStatus: { name: "Analyzing" }`. The ticket
    flow is Entwurf (draft) → Analyzing (this run) → Bereit (ready, set by the team when the
    refinement approves it, never by this run). Analyzing not among the issue's transitions
    (`listJiraIssueTransitions`): leave the status as it is and report that the workflow lacks it.
- Report the ticket URL, what changed in it and its status. The draft file stays unstaged.
