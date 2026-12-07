# radio-group → Figma validation (Phase 4)

Run 03.12.2026. Set `RadioGroup` 7230:1910 (16 variants) in the owner's frame 7201:1519, stack
7230:1517. Header checked on the owner's report. **Verdict: pass** (Figma side); code-side
finding F11 in `../radio.figma-validation.md`.

## 0 · `figma-check-set.mjs radio` (second run)

| check                | verdict       | found                                            | expected                                                        |
| -------------------- | ------------- | ------------------------------------------------ | --------------------------------------------------------------- |
| variant axes         | pass          | tile, vertical, disabled, invalid, loading       | vertical, tile, disabled, invalid, loading                      |
| options (5 axes)     | pass          | false · true each                                | false · true                                                    |
| variant combinations | pass          | 16                                               | 16                                                              |
| text properties      | pass          | label, description, invalid text                 | same                                                            |
| text defaults        | pass          | Label / Description / Invalid text               | same                                                            |
| text bindings        | pass          | label 16/16, description 12/12, invalid text 4/4 | same                                                            |
| paint bindings       | pass          | 0 unbound, 0 local                               | 0 / 0                                                           |
| numeric bindings     | review → pass | control.width=320 (×4)                           | `bind: false` in tokens: (tile=true, vertical=false wrap width) |

First run: `variant combinations` fail 16 / 32 — mapping error (states listed as variant props),
fixed in the mapping file, not in Figma (see owner's Repair log).

## 3 · Mapping — pass

Columns default · disabled · invalid · loading (declaration order), rows tile × vertical; booleans
`show label` (true), `optional` (false), `show description` (true); SLOT `radios`.

## 4 · Bindings

- 4a pass — part of the owner's 2,356-paint sweep, 0 mismatches. Legend / description typography
  bound (Form/Default|Disabled/Label|Description/Typo family, weight, size; Alias LetterSpacing).
- 4b pass — nested instances: Radio ×16 (set key 5a67312a…), RadioTile ×16 (c143e370…),
  SpinnerCircle sm ×4 (2f13ce3e…), IconAlert glyph ×4 (ac1618e4…); none exposed.
- 4c pass — fixed alert icon: glyph nested directly in an `icon` frame (Icon/Size/Base,
  Icon/Padding/Base), vector fill `🧩 Component/Form/Danger/Color/Description` ×4, invalid=true only.
- 4d pass — `radios` SLOT on 16/16, preferred [Radio, RadioTile]; default fill 2 × Radio "Radio 1/2"
  (tile: RadioTile "Value 1", "Value 2" checked); drivenBy disabled / invalid on every slotted
  instance matches its variant (0 wrong).
- 4e n/a — no state axis, no reactions expected.

## 5 · Layout — pass

Grid 3 col + 3 row dividers (3 / 3), prototype styling, order `Column Labels > RadioGroup > Grid`,
352 × 247 cells; top-left = default 7230:1588.

## 6 · Snapshots

- field, field-invalid, tile-basic — pass (legend bold navy, radios inline, description hint
  colour; invalid → red radios; tile: stacked full-width tiles). field-invalid renders the
  description in red without the icon because the case sets no `invalid-text`; Figma's
  invalid=true shows icon + `Invalid text` per the mapping (invalidText set).
- field-disabled, tile-disabled — see F11 (code-side): Figma follows the token chain.
- field-vertical — pass (stacked, 4px).
