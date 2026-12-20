# ds-tab-panel Figma validation (TabPanel)

Run 14.12.2026, re-run 15.12.2026 after the scroll-button change (TabPanel untouched, instances in the four owner sets re-read: 240 in the panel sets, 0 in the navigation sets). Family-level checks and the repair log are in
`../tabs/tabs.figma-validation.md`. Verdict: **blocked** (property order not confirmed), no `fail`.

| check                    | result           | evidence                                                                                                                                                                                                                                                                     |
| ------------------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node and type            | pass             | 8836:4564 is a single COMPONENT (gate Q7). The script row `node: fail (not found)` is an artifact: it looks for a COMPONENT_SET.                                                                                                                                             |
| 3a Axes, text properties | pass             | no variant axis, no text property; one SLOT `content` (open, empty, no preferred values)                                                                                                                                                                                     |
| 3a Property order        | **not verified** | target `[content]`, the only property; creation order matches. The human confirms.                                                                                                                                                                                           |
| 4a Bindings              | pass             | padding left/right = `TabPanel/PaddingX` (0), top/bottom = `TabPanel/PaddingY` (16); matches `tab-panel.host.scss` (`--ds-tab-panel-padding-y/x`) when used standalone. Inside `Tabs` the instances rebind to `Tabs/Panel/*` (repair 1 in the owner file), as the code does. |
| 4b-4e                    | n/a              | no nested instance, no icon slot, no interaction                                                                                                                                                                                                                             |
| 5 Layout                 | pass             | one component in a `cell` frame (600 × 132), no divider grid needed for a single component                                                                                                                                                                                   |
| 6c Snapshots             | n/a              | no TabPanel snapshot of its own                                                                                                                                                                                                                                              |

## Repair log

No repair on this component. Its instances inside Tabs / TabsInverted were repaired; see the owner file.

## Verdict

TabPanel: **blocked** (property order not verified). No `fail`.
