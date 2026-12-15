# figma — reference

## Update run

The component is already in Figma (`<name>.figma.md` has a `figmaComponentKey`) and its code
moved on. Get the gaps first with `ds-figma-check`: **build** (added prop, value, part, member)
and **removal** (`@deprecated`, or gone from code). No gap → say so and stop; there is nothing
to build.

**The human picks what goes into Figma.** Before **plan**, show the gap list and ask per gap:
into Figma, or not. Not every prop belongs there (a `disabled` state does, a `name` does not).
A declined **build** gap gets an `excluded` row in `<name>.figma.md` (`ds-figma-map`), so the
check stops reporting it; a declined **removal** stays red. The run goes on with the rest.

The steps are the same list. What changes on an existing set:

| Step                              | Update run                                                                                                                                                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| plan                              | Only the gap rows: per added prop, value or part its token, its axis and the new variant count; the removals under their own heading. Rows that did not change are not re-planned                                     |
| gate: hand off code findings      | As in a first run                                                                                                                                                                                                     |
| tokens, figma variables           | As in a first run, for the new rows only                                                                                                                                                                              |
| gate: approve variant grouping    | Also shows every removal — the variants and mapping rows that go, and that instances designers placed break — and the new count. The answer goes to the brief's `## Gate decisions`                                   |
| figma default                     | `ds-figma-map` only: it adds the rows and options of the **build** gaps and fixes broken YAML. It leaves every removal alone (Drift mode owns those, after approval). The default variant exists, so nothing is built |
| gate: approve the default variant | Skipped (`board.mjs set "approve the default variant" skipped "update run"`), unless an added prop changes the default variant: then the dispatch also updates it in place and the gate stays                         |
| figma build                       | The dispatch says `update` and names the changed mapping rows: `ds-figma-build` → Modes → Update                                                                                                                      |
| figma review                      | The dispatch says `drift`, and `removals approved: <the list>` when the grouping gate approved them: `ds-figma-review` → Drift mode. A "needs figma build" hand-back → dispatch figma build once more                 |
| figma docs                        | Only the sections the gaps touch: Anatomy for a part, Measurements for a size, Copy me when the default variant changed. None touched → skipped                                                                       |
| guidelines and stories            | Only when the guidance changes                                                                                                                                                                                        |
| gate: approve the Figma sections  | Show the `--drift` table, all rows passing (a removal the human did not approve stays red: name it). The issue closes as the last-gate note in `SKILL.md` says; the comment lists what was built and what was removed |

`update`, `drift` and `removals approved: …` are the run's mode and a gate answer the dispatch
cannot read anywhere else. They are the one exception to "never the plan's decisions restated".

An approved removal that is not in the dispatch is not deleted: Drift mode only reports it.

**Only mapping-file gaps** (broken YAML, nothing to build or remove): after **figma default**, mark
**figma build**, **figma review** and **figma docs** `skipped "mapping file only"` and go to the
last gate. Nothing in Figma changed.
