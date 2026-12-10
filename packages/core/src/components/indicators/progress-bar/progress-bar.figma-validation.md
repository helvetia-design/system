# ds-progress-bar — Figma validation (10.12.2026)

File `NzMFv5HwO14Mmro8bWyvlO`, page `Core / Indicators`, frame `Progress Bar Documentation` (`7009:1337`).
Set: `ProgressBar` (`7009:1991`, key `b546424fa74a44fc64050eedcc66c3b2552c0cac`), 20 variants after the
`full width` fan-out (replaces the 27.11.2026 report). Data read with `figma-check-set.mjs` plus one read-only
detail call; set screenshot `7009:1348`, zoomed variant renders `7009:1989` / `8707:2876`.

## 0. Scripts

`check-mapping-coverage.mjs progress-bar`

| check                             | verdict | found              | expected                                                                   | details                                      |
| --------------------------------- | ------- | ------------------ | -------------------------------------------------------------------------- | -------------------------------------------- |
| family members                    | pass    | 1 owner, 0 sub     | 1 owner                                                                    | owner: ds-progress-bar; sub-components: none |
| ds-progress-bar: mapping file     | pass    | exists             | packages\core\src\components\indicators\progress-bar\progress-bar.figma.md |                                              |
| ds-progress-bar: valid YAML       | pass    | all sections parse | all sections parse                                                         |                                              |
| ds-progress-bar: props            | pass    | 4 / 4              | 4 / 4                                                                      |                                              |
| ds-progress-bar: parts in anatomy | pass    | 1 / 1              | 1 / 1                                                                      |                                              |
| ds-progress-bar: no focus state   | pass    | no state axis      | no `focus`                                                                 |                                              |

`figma-check-set.mjs progress-bar` (final run)

| set         | check                | verdict | found                                   | expected                                | details                        |
| ----------- | -------------------- | ------- | --------------------------------------- | --------------------------------------- | ------------------------------ |
| ProgressBar | variant axes         | pass    | background, color, full width           | background, color, full width           |                                |
| ProgressBar | options `background` | pass    | dark · light                            | dark · light                            |                                |
| ProgressBar | options `color`      | pass    | primary · purple · yellow · red · green | primary · purple · yellow · red · green |                                |
| ProgressBar | options `full width` | pass    | false · true                            | false · true                            |                                |
| ProgressBar | variant combinations | pass    | 20                                      | 20                                      |                                |
| ProgressBar | text properties      | pass    | none                                    | none                                    |                                |
| ProgressBar | paint bindings       | pass    | 0 unbound, 0 local                      | 0 unbound, 0 local                      |                                |
| ProgressBar | numeric bindings     | review  | 1                                       | 0                                       | (variant root).width=320 (×20) |

`numeric bindings` review row: the track width has no token (code `width: 100%`, `.host.scss:32`); recorded
in the mapping file's `tokens:` as `track.width` `bind: false` (repair 1) → pass.

## 2. Header

| Check                      | Result                | Evidence                                                                                                   |
| -------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------- |
| kicker                     | pass                  | `Core / Indicators`                                                                                        |
| component                  | pass                  | `Progress Bar`                                                                                             |
| lead = JSDoc lead verbatim | pass                  | "Progress bar displays a track with a filled line that shows …" = `progress-bar.tsx` JSDoc                 |
| review-status              | pass                  | `Status: REVIEW`                                                                                           |
| VERSION                    | pass (after repair 2) | was `v0.1.0`; `packages/core/package.json` = `0.2.0` → `v0.2.0`                                            |
| LAST UPDATED               | pass (after repair 2) | was `27.11.2026`; this run wrote the frame → `10.12.2026`                                                  |
| links                      | pass                  | unchanged since 27.11.2026 (storybook / toky `?filter=progressbar` / github), as in mapping `header.links` |

## 3. Props / splits

| Check               | Result | Evidence                                                                                                       |
| ------------------- | ------ | -------------------------------------------------------------------------------------------------------------- |
| Code values ⊆ Figma | pass   | `PROGRESS_BAR_BACKGROUNDS`, `PROGRESS_BAR_COLORS` all present; `fullWidth` boolean → `full width` false · true |
| Figma values ⊆ code | pass   | no extra axis/option (`value` excluded per gate)                                                               |
| Defaults            | pass   | background `dark`, color `primary`, full width `false` = `.tsx` defaults                                       |
| Naming              | pass   | lowercase props/values (`full width` with a space), set `ProgressBar`, no `sub-label`                          |
| Text properties     | pass   | script row; none expected                                                                                      |
| Top-level splits    | pass   | one set, 20 variants ≤ 500                                                                                     |

## 4. Bindings (20 variants)

| Check                                      | Result | Evidence                                                                                                                         |
| ------------------------------------------ | ------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Track fill                                 | pass   | each variant → `ProgressBar/<Color>/<Background>/Color/Background` matching its name (both `full width` options)                 |
| Line fill                                  | pass   | `line` → `ProgressBar/<Color>/Line/Color/Background` per color                                                                   |
| Paint = resolved value                     | pass   | 40 paints compared with `resolveForConsumer`, 0 mismatches                                                                       |
| Heights                                    | pass   | variant root `height` bound on all 20 (`ProgressBar/Height`)                                                                     |
| Track radius, full width=false             | pass   | 10/10 (7009:1989, 7014:1335/1338/1344/1347/1353/1356/1364/1367/1371): 4 corners bound to `🧩 Component/ProgressBar/Radius`, 9999 |
| Track radius, full width=true              | pass   | 10/10 (8707:2876–2894): 0,0,0,0, unbound — intentional literal `.host.scss:42-43`                                                |
| Line radius                                | pass   | all 20: TL/BL 0, TR/BR 9999 bound to `ProgressBar/Radius` (`.host.scss:53-54`)                                                   |
| Clip / line resize                         | pass   | `clipsContent` true on all 20; `line` 160×4, constraints SCALE/STRETCH                                                           |
| No other styled values                     | pass   | strokes 0 on track and line                                                                                                      |
| Nested / icon slots / slots / interactions | pass   | none expected, none present (no `state` axis)                                                                                    |

## 5. Layout

| Check                | Result | Evidence                                                                                                                                                                                                                                                                                                                |
| -------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Outer stroke         | pass   | set dash [10,5], weight 2 — unchanged from the 27.11 template copy                                                                                                                                                                                                                                                      |
| Divider count        | pass   | `Grid` 7009:1412 children: `divider-col` 1 / 1, `divider-row` 9 / 9                                                                                                                                                                                                                                                     |
| Divider geometry     | pass   | col x=352 h=360; rows y=36·k (k=1…9) w=704; set 704×360, cells 352×36                                                                                                                                                                                                                                                   |
| Divider styling      | pass   | col RECTANGLE w 0.01, strokeLeftWeight 2, dash 10,5; rows LINE weight 2, dash 10,5 (cloned from divider-row-1)                                                                                                                                                                                                          |
| Layer order          | pass   | `Column + Box`: Column Labels, ProgressBar, Grid                                                                                                                                                                                                                                                                        |
| Renders              | pass   | all 9 rows `absoluteRenderBounds` non-empty; col visible on screenshot `7009:1348`                                                                                                                                                                                                                                      |
| Cell grid            | pass   | variants 320×4 at x 16/368, y 16+36·r (r=0…9)                                                                                                                                                                                                                                                                           |
| Labels               | pass   | columns unchanged (`dark` 176, `light` 528, `background` centred on 704); lane `full width` x 0: axis cy 40 (= `color` axis line), `false` cy 146 = rows 0–4 centre, `true` cy 326 = rows 5–9 centre; brackets x 63 (lane 55 + 8), y 64/244, h 164 (group − 8 each end); lane `color` x 85 (63+14+8), values cy 74+36·r |
| Ordering             | pass   | first layer + top-left = `background=dark, color=primary, full width=false`; `false` before `true`; layers in reading order                                                                                                                                                                                             |
| Axis placement       | pass   | one column axis (`background`), other axes on rows, fewest options outermost (`full width` 2 › `color` 5) per `PHASE-2-PROPOSE.md` "3+ same-layer axes". Plan §3 sketched a second column axis — see the mapping file Notes                                                                                             |
| Inverted background  | pass   | no inverted stack                                                                                                                                                                                                                                                                                                       |
| Leftovers            | pass   | no `review` frame; all labels, brackets, dividers `visible`                                                                                                                                                                                                                                                             |
| Variations structure | pass   | no `show` boolean → no Variations section (doc column: copy-me, anatomy, measurements)                                                                                                                                                                                                                                  |

## 6. Visual snapshots

| Check                     | Result | Evidence                                                                                                                                                                   |
| ------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| dark-variants             | pass   | snapshot: rounded tinted tracks, rounded line end at 50% = `background=dark, full width=false` column (zoomed render 7009:1989: pill track)                                |
| light-variants            | pass   | white tracks, rounded line = `background=light, full width=false` (white on white set fill, as before)                                                                     |
| full-width                | pass   | snapshot: square track ends, line rounded at 50%, square at 100% = `full width=true` (zoomed render 8707:2876: square track, rounded line end)                             |
| basic / value             | pass   | value-only cases — `value` excluded; 50% shape matches                                                                                                                     |
| Grid lines visible        | pass   | screenshot `7009:1348`: 1 vertical, 9 horizontal dashed lines                                                                                                              |
| Variations                | pass   | none expected                                                                                                                                                              |
| Anatomy drawing fits      | pass   | default variant size unchanged (320×4); marker-A x 236 = line centre 248 − 12; marker-track x 396 = empty-track centre 408 − 12; leaders end y 62 = 4 above the bar (y 66) |
| Measurements drawing fits | pass   | instance 320×4 centred in 656 `stage` (x 168); height marker on the left edge; radius marker removed per gate 7; screenshot of `7009:1344` shows no overlaps               |

## Verdict: **pass**

## Repair log

1. 27.11.2026 — `Variations structure` failed: `kind=variations` placeholder `Section` (`7009:1342`) left
   from the template though the component has no `show` boolean. Removed. Re-check: pass.
2. 10.12.2026 (iteration 1 of 3) — `numeric bindings` review (variant root width 320 ×20, no token): added
   `track.width` `bind: false` to the mapping file's `tokens:`. Header `VERSION` `v0.1.0` → `v0.2.0` and
   `LAST UPDATED` `27.11.2026` → `10.12.2026` (text nodes `I7009:1338;2389:15021`, `I7009:1338;2389:15024`).
   Re-check: pass.
