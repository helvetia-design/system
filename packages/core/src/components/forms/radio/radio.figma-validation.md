# radio → Figma validation (Phase 4)

Run 03.12.2026, after the fan-out. File `NzMFv5HwO14Mmro8bWyvlO`, page `Core / Forms`, frame
`Radio Documentation` 7201:1519. Sets: `Radio` 7220:1588 (42), `RadioTile` 7223:1596 (420).
Family: `radio-group/radio-group.figma-validation.md`. **Family verdict: blocked** (no Figma
fail; Variations snapshots missing, F10; one code-side finding F11).

## 0 · Scripts

`check-mapping-coverage.mjs radio`: every row pass except
`ds-radio-group: parts in anatomy | fail | 1 / 6 | missing: inner, control, description, start, end`
— expected: the plan and `families.md` §5 give a wrapping sub-component no anatomy entry. Reported,
not changed.

`figma-check-set.mjs radio` (second run, after the RadioGroup mapping fix below):

| set       | check                                       | verdict       | found                                                                       | expected                                                                            |
| --------- | ------------------------------------------- | ------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Radio     | variant axes                                | pass          | label position, checked, state, disabled, invalid                           | checked, label position, state, invalid, disabled                                   |
| Radio     | options checked / label position / state    | pass          | false·true / right·left·top / default·hover·active                          | same                                                                                |
| Radio     | variant combinations                        | pass          | 42                                                                          | 42                                                                                  |
| Radio     | text properties / default / binding `label` | pass          | label / Label / 42                                                          | label / Label / 42                                                                  |
| Radio     | reactions                                   | pass          | 36                                                                          | 36                                                                                  |
| Radio     | paint bindings                              | pass          | 0 unbound, 0 local                                                          | 0 unbound, 0 local                                                                  |
| Radio     | numeric bindings                            | pass          | 0                                                                           | 0                                                                                   |
| Radio     | layer `dot`                                 | pass          | 21                                                                          | 21                                                                                  |
| RadioTile | variant axes                                | pass          | checked, hide trigger, label position, tile color, state, disabled, invalid | same set                                                                            |
| RadioTile | options (5 axes)                            | pass          | incl. tile color base·purple·green·yellow·red                               | same                                                                                |
| RadioTile | variant combinations                        | pass          | 420                                                                         | 420                                                                                 |
| RadioTile | text properties / default / binding `label` | pass          | label / Label / 420                                                         | label / Label / 420                                                                 |
| RadioTile | reactions                                   | pass          | 360                                                                         | 360                                                                                 |
| RadioTile | paint bindings                              | pass          | 0 unbound, 0 local                                                          | 0 unbound, 0 local                                                                  |
| RadioTile | numeric bindings                            | review → pass | (variant root).width=320 (×420)                                             | listed as `bind: false` in tokens: (representation width, code fills its container) |
| RadioTile | layer `dot`                                 | pass          | 210                                                                         | 210                                                                                 |

## 2 · Header — pass

7201:1520: kicker `Core / Forms`; component `Radio`; lead = radio.tsx JSDoc lead verbatim;
review-status `status=review`; VERSION `v0.2.0` (packages/core 0.2.0); LAST UPDATED `03.12.2026`;
links storybook `…/docs/components-forms-radio-radio--radio`, toky `?filter=radio`, github
`…/components/forms/radio` (read back with `getRangeHyperlink`).

## 3 · Prop / state mapping

- 3a pass — props, states, text property as above; names lowercase, sets PascalCase, sub-labels
  `Radio` / `RadioTile` equal set names. `disabled` blocked (true only on default), `invalid`
  interactive (3 states).
- 3b pass — `tile` split (rule 1 + rule 3: 840 > 500); no inverted axis; each set ≤ 500.
- 3c pass — 2 sets in this mapping file, names match `sets:`.

## 4 · Bindings

- 4a pass — 2,356 bound paints over the 3 family sets, stored colour + opacity equal
  `resolveForConsumer` on every one (0 mismatches); 53 distinct variables, all remote, all in
  `tokens:`. lineHeight 150% / NONE / ORIGINAL literals recorded; letterSpacing bound to
  `🔗 Alias/🔤 Text/LetterSpacing/Text`.
- 4b pass — no nested DS instances in Radio / RadioTile.
- 4c pass (n/a) — no icon slot or fixed icon on ds-radio (brand icon not built, gate Q5).
- 4d pass — `hint` SLOT on 42/42 and 420/420 variants, last in the row (RadioTile: ABSOLUTE
  top-right), preferred [] (ds-hint not in Figma, gate Q4), default empty, `show hint` false.
- 4e pass — reactions 36/36 and 360/360 (script).

## 5 · Layout

- 5a pass — Radio Grid 6 col + 5 row dividers (expected 6 / 5), RadioTile 6 / 59 (6 / 59);
  col RECTANGLE 0.01 wide, strokeLeft 2, dash [10,5]; row LINE stroke 2, dash [10,5]; outer stroke
  2, dash [10,5]; order `Column Labels > set > Grid`; every divider-row has render bounds.
- 5b pass — Radio column value centres 53/158/263/368/473/578/683 on 105px cells; `state` centred
  on cols 1–3 (158), `invalid` on cols 5–7 (578); row values centred (false 201, true 489, right 105
  …), axis names at y 40 on the value line. Same generator for RadioTile.
- 5c pass — top-left / first layer = default (7203:1538, 7223:1588); state on columns; options
  canonical; component-state columns in declaration order (disabled before invalid).
- 5d pass — no `review` frame, no hidden node in `Sets` outside variants; no inverted stack.
- 5e pass — `kind=variations` right after `copy-me`; Radio preview 3 instances (show hint true ·
  right / left / top), RadioTile preview 1 (show hint true); every other prop at default.

## 6 · Snapshots

- 6a/6b pass — screenshots 7220:1517 (Radio) and 7223:1517 (RadioTile): every grid line visible.
- 6c basic, invalid, disabled — pass (navy / red / grey ring, filled dot when checked).
- 6c tile-basic, tile-disabled, tile-stack-multicolor-selected — pass (grey vs navy border, no
  fill; coloured fill + navy border with label position top).
- 6c invalid-disabled — pass (renders as disabled; no combo variant).
- 6e Variations — **not verified** (4 entries): no `slot="hint"` case in radio.visual.html (F10).
- 6f Anatomy — pass: RadioTile instance 168,66 centred in diagram-area (656); marker dots at y 16, x = part centre − 12 (input 186, slot glyphs 226.5, label top edge 337, hint 448), leaders end 4px above each part top (84 / 90.3 / 66 / 82). Hint marker points at the empty hint SLOT (no ds-hint in Figma).
- 6f Measurements — pass: Radio 292,100; Text box = slot text 324,112 41×24; insets 292,100 / 292,144 73×4; gap hatch 316 8×48; size dim 292–316; min-height dim left x 264 over 100–148; dot dim 300–308 above Radio (checked) 292,270, Icon size on the dot 300,290 8×8. Screenshot 7201:1526: no overlapping markers (behaviour card re-checked with node.screenshot, the MCP render was stale).

## Code-side findings

- **F11 (component-engineer / test-engineer):** RadioGroup disabled. SCSS binds
  `--ds-form-disabled-color-label/-description` → Alias Text Disabled → Grey.6 `#313131`; Figma
  binds those variables (`#313131`). Baseline `radio-field-disabled` renders legend and
  description `#747474`, `radio-tile-disabled` renders them in the enabled colours (`#000d6e`,
  `#656ea8`). Pixel samples from the PNGs. Either the baselines are stale or the disabled
  cascade doesn't reach the legend; Figma left on the tokens.
- **F10 (open):** no `hint` / `tile-hide-trigger` snapshots.

## Repair log

- Iteration 1 (mapping, no Figma change): `radio-group.figma.md` listed `loading`/`invalid`/
  `disabled` as plain variant props, so the script expected the full cross (32). Moved them to
  `componentStates` (one column each, plan §3) → 16/16. RadioGroup text node for `label` renamed
  in the mapping (`legend` frame › `label` text). 320 literals recorded as `bind: false`.
- Iteration 2 (Figma, 03.12.2026 — code change radio.host.scss:136/141, disabled/invalid tiles
  ignore tile color): RadioTile 7223:1596 was a lie — 108 checked disabled/invalid cells
  (tile color≠base or hide trigger=true) carried the colour / Tile/Default fill (e.g.
  `checked=true, tile color=green, invalid=true` fill = Tile/Green/Color/Background). Rebound their
  label fill + stroke to the `tile color=base, hide trigger=false` cell with the same other values
  (paints cloned, bindings kept). Variant count unchanged: 420.

## Re-run 03.12.2026 (after iteration 2) — RadioTile

| check                                                              | verdict | evidence                                                                             |
| ------------------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------ |
| variant axes / options / combinations                              | pass    | 7 axes unchanged, 420 / 420                                                          |
| disabled/invalid cell = base-tile cell (fill, stroke, input, slot) | pass    | 216 / 216 compared, 0 mismatches                                                     |
| enabled checked fill per tile color / hide trigger                 | pass    | 90 / 90 bind the expected Tile/<Color> or Tile/Default variable                      |
| paint bindings                                                     | pass    | 0 unbound SOLID paints over 420 variants and descendants                             |
| hide trigger → input hidden                                        | pass    | 420 / 420                                                                            |
| disabled only on state=default, no disabled+invalid combo          | pass    | 0 combos                                                                             |
| visual (screenshot 7223:1596, once)                                | pass    | disabled and invalid columns uniform across all five colours and both trigger values |
| snapshot of a coloured disabled/invalid tile                       | blocked | radio.visual.html has no tile-color × disabled/invalid case (adds to F10)            |

Anatomy (RadioTile default instance), Measurements (Radio), Copy me (Radio default) and Variations
(enabled, show hint) show no affected cell — not changed. **Family verdict: still blocked**, only by
F10 (snapshots) and code-side F11; 0 Figma fails.
