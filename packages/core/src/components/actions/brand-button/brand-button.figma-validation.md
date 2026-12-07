# brand-button → Figma validation (Phase 4)

> Run 1 — 07.12.2026, after the realign to `ds-brand-button` (brief decisions 19–25). Live file
> `NzMFv5HwO14Mmro8bWyvlO`, page `Core / Actions`, set `BrandButton` `6645:2413`, doc frame
> `7783:2918`, mapping `brand-button.figma.md`. Read-only. 0 repairs.
>
> Earlier runs (03.12.2026, as `ButtonBrandIcon`, Runs 1–5, 2 repairs) lived in the deleted
> `button/button-brand-icon.figma-validation.md` (git history).

## Realign (07.12.2026) — key survival

In place on `6645:2413`: `editComponentProperty` `brand size` → `size`, `brand icon#6645:0` → `icon`;
variant names `color=brand-<c>` → `color=<c>`; set `ButtonBrandIcon` → `BrandButton`.

| Check             | Before                         | After                                                                                                                                    | Result |
| ----------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Set key           | `8193ba29…`                    | `8193ba29…`                                                                                                                              | pass   |
| Variant keys      | 40                             | 40 / 40 identical                                                                                                                        | pass   |
| Instances in file | 13 (6 doc frame, 7 playground) | 13 / 13 same main component, values mapped 1:1 (`brand size`→`size`, `brand-purple`→`purple`, `brand icon`→`icon`), label overrides kept | pass   |

## Step 0 — scripts

| Script                                    | Result                                                                                        |
| ----------------------------------------- | --------------------------------------------------------------------------------------------- |
| `check-mapping-coverage.mjs brand-button` | pass — mapping found, YAML parses, props 14 / 14, parts 4 / 4, no focus, text default `Label` |
| `figma-check-set.mjs brand-button`        | pass — 12 / 12 rows (below)                                                                   |

| check                | verdict | found                                 | expected           |
| -------------------- | ------- | ------------------------------------- | ------------------ |
| variant axes         | pass    | size, color, state, disabled, loading | same               |
| options `size`       | pass    | base · lg                             | base · lg          |
| options `color`      | pass    | purple · red · yellow · green         | same               |
| options `state`      | pass    | default · hover · active              | same               |
| variant combinations | pass    | 40                                    | 40                 |
| text properties      | pass    | label                                 | label              |
| text default `label` | pass    | Label                                 | Label              |
| text binding `label` | pass    | 40                                    | 40                 |
| reactions            | pass    | 24                                    | 24                 |
| paint bindings       | pass    | 0 unbound, 0 local                    | 0 unbound, 0 local |
| numeric bindings     | pass    | 0                                     | 0                  |
| layer `spinner`      | pass    | 8                                     | 8                  |

## Checks

| #   | Check                                    | Result | Evidence                                                                                                                                                                                                                                                                                                                                              |
| --- | ---------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Nodes located                            | pass   | set `6645:2413` key = mapping; doc frame `7783:2918` renamed `Brand Button Documentation`                                                                                                                                                                                                                                                             |
| 2   | Header                                   | pass   | component `Brand Button`; lead = `brand-button.tsx:56` JSDoc; `LAST UPDATED 07.12.2026`; Storybook `…/?path=/docs/components-actions-brandbutton-brandbutton--brand-button` (`brand-button.doc-config.ts` tabs[0]); Toky `?filter=brand-button`; GitHub `…/actions/brand-button`; `review-status` = `review` (awaiting human approval of the realign) |
| 3a  | Enum code → Figma                        | pass   | `BRAND_BUTTON_SIZES` [lg] + unset → `size` base · lg; `BRAND_BUTTON_COLORS` purple · red · yellow · green → `color` same; `disabled`, `loading` axes present                                                                                                                                                                                          |
| 3a  | Enum Figma → code                        | pass   | every Figma `size` / `color` value maps to code (base = unset); no `brand-*`, no `sm` left; no `@deprecated` values in code                                                                                                                                                                                                                           |
| 3a  | Props / naming                           | pass   | `icon#6645:0` INSTANCE_SWAP (default `BrandIconCar` 6627:694, 4 preferred), `label#6645:145` TEXT; all lowercase; set `BrandButton` PascalCase = code name                                                                                                                                                                                            |
| 3c  | Set count / names                        | pass   | 1 set `BrandButton` = mapping `sets:`; stack `6646:1621` renamed `BrandButton`                                                                                                                                                                                                                                                                        |
| 4a  | Padding                                  | pass   | 40 / 40 bound to library var key `54b64334…` (`VariableID:13:1341`, code `BrandButton/Padding/Mobile`; Figma name still `Button/BrandIcon/…`, accepted gap 2)                                                                                                                                                                                         |
| 4a  | Icon size                                | pass   | `brand-icon` width → `BrandIcon/Size/<Base\|LG>` per `size` on 40 / 40                                                                                                                                                                                                                                                                                |
| 4a  | Colors                                   | pass   | background → `Button/Color/Brand<Color>/<Base\|Hover\|Active>/Background`, disabled + loading → `Button/Color/Disabled/Base/Background` on 40 / 40 (token-check #1)                                                                                                                                                                                   |
| 4b  | Nested spinner                           | pass   | 8 / 8 loading variants: instance of `Spinner`, width 80 / 176 per `size` (interim `BrandIcon/Size/*`, accepted gap 3)                                                                                                                                                                                                                                 |
| 4c  | Icon slot `icon`                         | pass   | `brand-icon` bound to `icon#6645:0` on 40 / 40; glyph fills `BrandIcon/Color/<Color>/Level1–3` on 24 enabled, `Disabled/Level1–3` on 8 disabled; hidden on 8 loading (code `hidden={loading}`)                                                                                                                                                        |
| 4e  | Interactions                             | pass   | script row: 24 / 24                                                                                                                                                                                                                                                                                                                                   |
| 5b  | Row / column labels                      | pass   | lane `size` (`lane-size` `6646:1625`), `color` values purple · red · yellow · green on 8 rows; axis names at the lane's left edge; screenshot: no overlap                                                                                                                                                                                             |
| 6c  | Snapshot `brand-button-states` (desktop) | pass   | disabled base / lg = grey tile, dark glyph, label; loading base / lg = grey tile, dark logo spinner in the icon's place, label kept — same as Figma `disabled=true` / `loading=true`                                                                                                                                                                  |
| 6e  | Anatomy legend                           | pass   | A `native`, B `icon`, C `label`, D `spinner` = `@part` tags (`brand-button.tsx:58–62`); B text updated to the code JSDoc wording                                                                                                                                                                                                                      |
| 6f  | Measurements                             | pass   | title `Drawing — base · purple`; table token layer names `BrandButton/Padding/{Mobile,Tablet}`, `BrandButton/Spinner/Size/{Base,LG}`; values unchanged                                                                                                                                                                                                |
| —   | Stale names in doc frame                 | pass   | 0 nodes named / reading `ButtonBrandIcon`, `brand size`, `brand-<color>`, `Button/BrandIcon`                                                                                                                                                                                                                                                          |
| —   | Device modes                             | n/a    | no Device-bound variable (padding static Mobile, gap 1)                                                                                                                                                                                                                                                                                               |

## Accepted deviations

1. **Padding tablet+**: static `BrandButton/Padding/Mobile` (12); tablet 24 not modeled — no
   `/Device` routing variable (user decision 23.11.2026, `docs/CODE_TO_FIGMA_TODOS.md`).
2. **Stale Figma variable names**: 13:1341 / 13:1342 still named `Button/BrandIcon/Padding/*`
   until the next full token sync (token-check #3).
3. **Spinner interim binding**: `BrandIcon/Size/*` until `BrandButton/Spinner/Size/*` is synced
   (brief decision 25; TODO in `brand-button.figma.md`).

## Verdict: `pass`

Both enum directions pass; all script rows pass; 3 accepted deviations.

## Repair log

- **Run 1 (07.12.2026):** no repairs needed.
