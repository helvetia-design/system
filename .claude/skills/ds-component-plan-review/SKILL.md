---
name: ds-component-plan-review
description: Review a component plan against its brief before the plan gate — comprehension, antagonistic and readiness passes — and write findings. Report only. Run by the isolated reviewer agent.
---

# ds-component-plan-review

Find what is wrong or missing in a plan before anyone builds from it. **Change nothing**: the
plan's author fixes, the human decides at the gate.

## Input

- `docs/plans/components/<component>-brief.md` — the standard. Its `## Gate decisions` win.
- `docs/plans/components/<component>-plan.md` — under review.
- `docs/plans/components/<component>-a11y-plan.md`, if it exists.

Read nothing about how the plan came to be. Sibling components and `docs/STYLE_GUIDE.md` are
fair game for pass 2.

## Pass 1: Comprehension

From the plan alone — before rereading the brief — write in ≤10 lines what will be built: API,
slots, states, what is out of scope. Then compare with the brief. Every mismatch is a finding:
the plan says something other than what was agreed, or says it so loosely you read it wrong.

## Pass 2: Antagonistic

Try to break it. One finding per hit:

- Contradictions inside the plan, or between plan and a11y plan.
- API out of line with siblings: prop and event names, `ds<Name>` events, `readonly` props,
  enum shapes, slot vs prop (`docs/STYLE_GUIDE.md`, the nearest shipped component).
- Defaults posing as decisions: a value no line of the brief asks for.
- A behavior with no test seam in `## Test seams`; a seam that tests an implementation detail.
- A styled value with no Component-layer token, or a token borrowed from another component.
- A11y gaps: no keyboard map for an interactive part, no touch alternative, contrast unclaimed
  for a new color.
- Scope the brief excluded, or a breaking change not called one.
- `## References` missing, or a row for Angular Material, Ionic, Swiss Post or Porsche that is
  empty or has no link (`none` is an answer; blank is not). A `## Touch` section that names no
  Ionic counterpart for an overlay, gesture or on-screen-keyboard case.
- A new feature built on a `@deprecated` member, value or token: it belongs on the replacement.

## Pass 3: Readiness

List every question an implementer would have to ask before writing code. Each is a finding:
the plan is not ready while one is open.

## Report

Write `docs/plans/components/<component>-review-plan.md`:

```markdown
# Plan review — <component>

## Restated (pass 1)

## Findings

| # | Pass | Severity | Where (plan § / file:line) | Problem | Suggested fix |

## Checked clean
```

Severity: **blocking** (wrong thing gets built, or an API decision is missing), **major**
(rework later), **minor** (wording, ordering).

## Done when

The human can read plan and findings side by side at the gate and decide without asking you.
