# step-panel → Figma validation

Run 07.12.2026 (iteration 1). Sub-component of `ds-steps`; family verdict in `../steps/steps.figma-validation.md`.
This report: **pass**. Component: StepPanel 8385:2690 (stack 8385:2619, in `cell` 8385:2691).

| #   | Check          | Result | Evidence                                                                                                                                                              |
| --- | -------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3a  | Props / naming | pass   | single COMPONENT (no axis: `selected` / `for` excluded, gate Q8); defs `content` SLOT only; name PascalCase, sub-label `StepPanel`                                    |
| 4a  | Token bindings | pass   | paddingTop/Bottom StepPanel/PaddingY (4aae8d55…), paddingLeft/Right StepPanel/PaddingX (00b84a97…); no fills                                                          |
| 4d  | Slot           | pass   | `content` 8385:2692 is a native SLOT, empty, no preferred instances (open slot, default fill empty). Empty, it keeps Figma's 100px default height (code: 0 + padding) |
| 5a  | Layout         | pass   | one cell, no axes → no labels, no dividers; `cell` frame 632×164 (component + 16) carries the template set's fill, dashed [10,5] w2 stroke and radius 5               |
| 6c  | Snapshots      | pass   | `basic`: panel content below the steplist with 16px block padding, 0 inline                                                                                           |

## Overall: pass

## Repair log

- Iteration 1: no Figma fails, no repairs.
