<!-- Part of the DS team docs. Agents, budget, status board, handoffs and shared rules: ../ds-team.md -->

# Workflow C — Feature on an existing component

Between A and B. Additive change to a component that already ships.

```text
feature request
  →  public API changes?   yes  →  grill the human  →  architect · ds-plan-component  →  ⛔ GATE
                           no   →  straight to the engineer
  →  component-engineer · ds-modify-component   (TDD cycles at the plan's test seams)
  →  needs a new token?    yes  →  token-engineer · ds-manage-tokens
  →  build out only what the change touches:
       test-engineer · coverage review + visual (new prop or state)
       ∥ a11y-expert (new interaction, colour or state)
       ∥ documentation-engineer · ds-manage-stories
  →  visual or token surface changed?
       yes  →  ds-audit-tokens and/or ds-a11y-audit, + ds-ui-polish-audit (🧙, report only)
               + ds-a11y-verify if a colour changed  →  repair by owner
  →  code-review skill (orchestrator, on the diff)  →  repair by owner
  →  ds-changeset (minor)
  →  Figma drift check     (only if it applies — see ../ds-team.md)
  →  issue-manager · ds-pr-body ∥ ds-issue-reply  →  ⛔ GATE  →  post   (see ../ds-team.md → GitHub)
  →  human reviews and commits
```

**Small-change lane.** A change is in the lane when the component source diff is small (about 30
changed lines or fewer, tests not counted) and adds no prop, event, method, slot or token. A new
value in an existing enum qualifies when its token already exists. In the lane the 🧙 dispatch
may also edit the story, `test/<name>.visual.html` and the variant list in
`test/<name>.a11y.play.ts`. A new `visual.html` section also gets its entry in
`test/<name>.variants.ts`, in the same dispatch; otherwise the visual and SSR suites miss the
variant. 🧪, 🛡️ and 📜 then review **read-only** in one parallel step and
report findings; 🧙 fixes them in one repair pass. File ownership outside the lane is unchanged.

**Build-out and review:** 🛡️ and 🧪 are dispatched together; `play:component` queues their
Playwright runs. 📜 runs no Playwright. The review step
starts each audit as soon as its own input is back (🧝 token-audit and 🧙 polish-audit after the
tokens step, 🛡️ audit after 🛡️'s build-out return (continued with `[step 7.2]` in the message), `code-review` after the whole build-out), and
repair is one dispatch per owner.

**Starting from a spec (`spec #N`, Workflow L):** read the issue instead of re-grilling and write the brief from it, as in Workflow A step 0.

**`code-review`** (mattpocock-skills, Standards + Spec) runs on the diff before the changeset: Standards against `docs/STYLE_GUIDE.md`, Spec against the brief and plan. Findings are routed to the owner like audit findings.

**A planner dispatch is always preceded by grilling** (Workflow A step 0), here too — a new
public prop is a permanent API decision. The branch that skips the planner skips the grilling
with it: a change whose shape is already settled does not need a design tree.

`ds-modify-component`, not `ds-implement-component` — backward compatibility and impact
assessment are the point. It runs test-first: one red → green `tdd` cycle per seam in the plan's
`## Test seams` (no plan: the engineer names the seams in its report). The test-engineer then
reviews that coverage read-only and adds the visual tests; its gaps go to the engineer's repair
round with the other findings. A new prop reaches stories (`ds-manage-stories`) and tests; a new
visual state reaches tokens too.

**A form component's value, event or disabled/validity behaviour reaches the frameworks too.**
The component-engineer runs `ds-framework-wrappers` to check the Angular value-accessor wrapper
still fits (and adds one if a shipped form component lacks it); the test-engineer extends its `apps/integration-angular` and
`apps/integration-react` tests (see ownership note ³).

**"Public API changes?" means a new prop, event, method or slot** — those need the architect
and the gate. **Adding a value to an existing enum does not.** Widening `BADGE_COLORS` is
additive, has one obvious shape, and goes straight to the engineer. Sending it through a plan
and a human gate is the same over-routing Workflow B exists to avoid.

**A new enum value fans out further than it looks.** For a new badge color, every one of these
is a separate owner's file:

| Artifact                                             | Owner                                        |
| ---------------------------------------------------- | -------------------------------------------- |
| `BADGE_COLORS` + `.host.scss` variant class          | component-engineer                           |
| `Component.Badge.<Color>.Color.Text` / `.Background` | token-engineer (`ds-manage-tokens`)          |
| the new swatch in `test/badge.visual.html`           | component-engineer                           |
| the `COLORS` array in `test/badge.a11y.play.ts`      | **a11y-expert** — contrast is the risk       |
| the story / `Variants` page                          | documentation-engineer (`ds-manage-stories`) |

**A new color always reaches the a11y-expert**, even though no interaction changed. A colour
pair is a contrast claim: text ≥ 4.5:1, UI ≥ 3:1, in the normal _and_ inverted rendering. The
`S3` trigger for a11y is therefore "new interaction **or new colour/state**", and the review
step must include `ds-a11y-verify`, not only `ds-a11y-audit` — the audit reads source and
cannot resolve a token chain to a computed ratio, so it will correctly report contrast as
`NOT_VERIFIED` and nothing else will check it.

Where the colour must also exist in Figma, `ds-code-to-figma` is a separate user-invoked run
after the tokens land.

**Optional · Retro** — the orchestrator's last line is "Type `/retro` to review how this run went." `retro` is user-invoked only (mattpocock-skills); no agent runs it.
