# spinner → Figma validation (Phase 4)

## Re-sync review 10.12.2026 (Workflow D stretch 2, plan `docs/plans/components/ds-spinner-figma-plan.md`)

Fan-out changes checked: 6 bottom labels → CENTER; `progress` rebuilt in all 8 circle variants
(same node ids, bindings kept). Step 0 scripts re-run; `figma-check-set` passed with the inactive
branches (no `state`, no conditional layers) left out.

| check                                                                                                  | verdict | found                                                                                                                                                                                                                     | code says                                                          |
| ------------------------------------------------------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `check-mapping-coverage.mjs spinner`                                                                   | pass    | 7/7 rows (1 owner, props 6/6, parts 2/2, default `Label`)                                                                                                                                                                 | —                                                                  |
| `figma-check-set` (4 sets × axes, options, combinations, text props/default/binding, paints, numerics) | pass    | 36/36 rows, 0 review                                                                                                                                                                                                      | —                                                                  |
| enums code → Figma / Figma → code                                                                      | pass    | `size` base·sm, `label position` right·bottom; variation/inverted = set split                                                                                                                                             | `spinner.interfaces.ts` unchanged                                  |
| label align per variant (16)                                                                           | pass    | right → LEFT, bottom → CENTER, 0 fails                                                                                                                                                                                    | `spinner.host.scss:175-183`                                        |
| `progress` geometry (8)                                                                                | pass    | VECTOR, cubic arc on r = (S − t)/2 from 3 o'clock, clockwise 72°, cap ROUND, align CENTER; base 15.09,12 6.91×9.51, sm 10.01,8 4.49×6.18; 0 fails                                                                         | `spinner.host.scss:94-108` (`20 80`, `pathLength 100`, round caps) |
| `ring` (8)                                                                                             | pass    | ELLIPSE S×S, stroke INSIDE                                                                                                                                                                                                | r = (S − t)/2, centred stroke                                      |
| `progress` centring — progress bbox centre == expected arc centre on ring (8 masters + 35 instances)   | pass    | masters: both arc endpoints on r = (S − t)/2 about `inner` centre (dev 0); bbox centre = centre of a 72° arc from 3 o'clock on that circle (Δ 0). Instances: `strokeGeometry` == master's, 35/35 after repair (was 32/35) | `spinner.host.scss:94-108`                                         |
| visual after repair: Variations `…6199:424`, Drawing — base `…6193:804`, sets `6199:261` / `6199:344`  | pass    | arc lies on the ring, lower right, both sizes, primary and inverted; matches snapshot `spinner-circle-sizes` Desktop                                                                                                      | —                                                                  |
| stored paint = resolved value                                                                          | pass    | 40 bound paints, 0 mismatches (inverted arc white)                                                                                                                                                                        | `Circle/Inverted/Progress` → white                                 |
| `Circle/Thickness/SM`                                                                                  | pass    | sm strokeWeight 3, bound                                                                                                                                                                                                  | 3                                                                  |
| snapshot `spinner-circle-sizes` (Desktop)                                                              | pass    | arc from 3 o'clock running down to ~6 o'clock, navy on grey ring = SpinnerCircle screenshot `6199:240`                                                                                                                    | —                                                                  |
| SpinnerCircleInverted screenshot `6199:287`                                                            | pass    | white arc on 40 % white ring, navy cell                                                                                                                                                                                   | —                                                                  |
| Variations SpinnerCircle (`…6199:436`, `…6199:452`)                                                    | pass    | instances of the right/bottom masters, 73×24 / 41×52 (unchanged sizes)                                                                                                                                                    | `spinner-circle-label`                                             |
| header                                                                                                 | pass    | lead = JSDoc lead; VERSION v0.2.0 = `packages/core/package.json`; LAST UPDATED 09.12 → **10.12.2026** (frame write)                                                                                                       | —                                                                  |
| anatomy parts                                                                                          | pass    | `inner`, `label` = `@part` tags (`spinner.tsx:30-31`)                                                                                                                                                                     | —                                                                  |

Repair log: no `fail` → 0 repair iterations. **Verdict: `pass`.**

**Correction 10.12.2026 (regression found by the human).** The numeric review missed this. Three
instances held in SLOT content of nested `Preview` instances (`…6199:424;2192:7499;6199:436`,
`…;6199:452`, `…6193:804;2192:7499;6220:661`) still rendered the OLD top-quarter stroke geometry
(render box 16.97×6.34 at `inner` +13.7,+10), so a stroke floated up and right of the ring. Their
`vectorPaths`, x/y and size were all reported correct, and the masters were correct. The fix toggled
`size` to the other value and back on each stale instance, which re-resolved the geometry; ids, w/h
overrides and bindings were kept. The centring row now compares each instance's `strokeGeometry`
with the master's, not just `vectorPaths`.

---

## Drift check 09.12.2026 (Workflow B, after code change)

Scope: `spinner.tsx` JSDoc lead, `spinner.host.scss` (`--spinner-circle-border-style` removed,
`--spinner-animation-duration` / `-easing` added), `--ds-spinner-circle-border-style` deprecated.

| check                                                               | verdict     | found (before → after)                                        | code says                                  |
| ------------------------------------------------------------------- | ----------- | ------------------------------------------------------------- | ------------------------------------------ |
| header lead (`I6193:549;2389:15016`)                                | fail → pass | old lead "…customizable color, size, and variation." → new    | new JSDoc lead                             |
| set descriptions Spinner / SpinnerInverted (`6198:242`, `6199:315`) | fail → pass | old lead prefix → new lead prefix                             | new JSDoc lead                             |
| border-style variable bindings                                      | pass        | 0 bindings to `13:2400` on all four sets                      | token deprecated, not read                 |
| animation duration / easing                                         | pass        | not represented (static frame)                                | motion only, no static value               |
| enums / props / parts                                               | pass        | unchanged (variation, size, label position; `inner`, `label`) | unchanged                                  |
| Foundation variable description `13:2400`                           | open        | old description                                               | deprecated `$description`, next token sync |

Repair log: iteration 1 rewrote the lead text and two set descriptions in place. The header
screenshot shows the lead wrapping onto two lines with no overflow. LAST UPDATED already read 09.12.2026.

**Verdict: `pass`**, with one open item outside the Figma component: the variable description sync.

---

> Run: 23.11.2026 (re-run 3, after Repair iteration 2; step 0 scripts re-run, rows unchanged; 6f
> Anatomy re-measured and re-screenshotted, every other check carried from re-run 2 — no frame write
> since except marker-A). Previous: re-run 2, current `PHASE-4-VALIDATE.md` incl. 6f. File `NzMFv5HwO14Mmro8bWyvlO`,
> page `Core / Indicators`, doc frame `6193:548`. Read-only; no temporary instances needed (no icon
> slots → 4c created 0, removed 0).

**Verdict: `pass`** — every check passes; nothing is `not verified`.

## Step 0 — check scripts (rows copied unchanged)

### `check-mapping-coverage.mjs spinner`

| check                            | verdict | found              | expected                                                         | details                                 |
| -------------------------------- | ------- | ------------------ | ---------------------------------------------------------------- | --------------------------------------- |
| family members                   | pass    | 1 owner, 0 sub     | 1 owner                                                          | owner: ds-spinner; sub-components: none |
| ds-spinner: mapping file         | pass    | exists             | packages/core/src/components/indicators/spinner/spinner.figma.md |                                         |
| ds-spinner: valid YAML           | pass    | all sections parse | all sections parse                                               |                                         |
| ds-spinner: props                | pass    | 6 / 6              | 6 / 6                                                            |                                         |
| ds-spinner: parts in anatomy     | pass    | 2 / 2              | 2 / 2                                                            |                                         |
| ds-spinner: no focus state       | pass    | no state axis      | no `focus`                                                       |                                         |
| ds-spinner: text default `label` | pass    | Label              | Label                                                            |                                         |

### `figma-check-set.mjs spinner` (regenerated, passed to `use_figma` unchanged)

| set                   | check                    | verdict | found                | expected                 | details |
| --------------------- | ------------------------ | ------- | -------------------- | ------------------------ | ------- |
| Spinner               | variant axes             | pass    | size, label position | size, label position     |         |
| Spinner               | options `size`           | pass    | base · sm            | base · sm                |         |
| Spinner               | options `label position` | pass    | right · bottom       | right · bottom           |         |
| Spinner               | variant combinations     | pass    | 4                    | 4                        |         |
| Spinner               | text properties          | pass    | label                | label                    |         |
| Spinner               | text default `label`     | pass    | Label                | Label                    |         |
| Spinner               | text binding `label`     | pass    | 4                    | 4                        |         |
| Spinner               | paint bindings           | pass    | 0 unbound, 0 local   | 0 unbound, 0 local       |         |
| Spinner               | numeric bindings         | pass    | 0                    | 0                        |         |
| SpinnerInverted       | variant axes             | pass    | size, label position | size, label position     |         |
| SpinnerInverted       | options `size`           | pass    | base · sm            | subset of base · sm      |         |
| SpinnerInverted       | options `label position` | pass    | right · bottom       | subset of right · bottom |         |
| SpinnerInverted       | variant combinations     | pass    | 4                    | 4                        |         |
| SpinnerInverted       | text properties          | pass    | label                | label                    |         |
| SpinnerInverted       | text default `label`     | pass    | Label                | Label                    |         |
| SpinnerInverted       | text binding `label`     | pass    | 4                    | 4                        |         |
| SpinnerInverted       | paint bindings           | pass    | 0 unbound, 0 local   | 0 unbound, 0 local       |         |
| SpinnerInverted       | numeric bindings         | pass    | 0                    | 0                        |         |
| SpinnerCircle         | variant axes             | pass    | size, label position | size, label position     |         |
| SpinnerCircle         | options `size`           | pass    | base · sm            | subset of base · sm      |         |
| SpinnerCircle         | options `label position` | pass    | right · bottom       | subset of right · bottom |         |
| SpinnerCircle         | variant combinations     | pass    | 4                    | 4                        |         |
| SpinnerCircle         | text properties          | pass    | label                | label                    |         |
| SpinnerCircle         | text default `label`     | pass    | Label                | Label                    |         |
| SpinnerCircle         | text binding `label`     | pass    | 4                    | 4                        |         |
| SpinnerCircle         | paint bindings           | pass    | 0 unbound, 0 local   | 0 unbound, 0 local       |         |
| SpinnerCircle         | numeric bindings         | pass    | 0                    | 0                        |         |
| SpinnerCircleInverted | variant axes             | pass    | size, label position | size, label position     |         |
| SpinnerCircleInverted | options `size`           | pass    | base · sm            | subset of base · sm      |         |
| SpinnerCircleInverted | options `label position` | pass    | right · bottom       | subset of right · bottom |         |
| SpinnerCircleInverted | variant combinations     | pass    | 4                    | 4                        |         |
| SpinnerCircleInverted | text properties          | pass    | label                | label                    |         |
| SpinnerCircleInverted | text default `label`     | pass    | Label                | Label                    |         |
| SpinnerCircleInverted | text binding `label`     | pass    | 4                    | 4                        |         |
| SpinnerCircleInverted | paint bindings           | pass    | 0 unbound, 0 local   | 0 unbound, 0 local       |         |
| SpinnerCircleInverted | numeric bindings         | pass    | 0                    | 0                        |         |

Not emitted by the script (no `state` axis → no reactions row; no `figmaCheck:` → no layer rows): covered by 4e below.

## Step 1 — locate nodes

| check         | result | evidence                                                                                                                                                                                                                            |
| ------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 nodes found | pass   | sets `6198:242` Spinner, `6199:315` SpinnerInverted, `6199:261` SpinnerCircle, `6199:344` SpinnerCircleInverted (`COMPONENT_SET`); doc frame `6193:548`; variations `6193:553`; both previews and all 4 variation `nodeId`s resolve |

## Step 2 — header (`Header` `6193:549`)

| check            | result | evidence                                                                                                                         |
| ---------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 2 kicker         | pass   | `Core / Indicators`                                                                                                              |
| 2 component      | pass   | `Spinner`                                                                                                                        |
| 2 lead           | pass   | the JSDoc lead verbatim ("Spinner displays an animated loading indicator with customizable color, size, and variation.")         |
| 2 review-status  | pass   | `review-status` `status=review` (text `REVIEW`)                                                                                  |
| 2 VERSION        | pass   | `v0.1.0` = `packages/core/package.json` `0.1.0`                                                                                  |
| 2 LAST UPDATED   | pass   | `23.11.2026` = last frame write (label-default fix and Repair log iteration 1, 23.11.2026)                                       |
| 2 link-storybook | pass   | → `https://helvetia-design.vercel.app/?path=/docs/components-indicators-spinner-spinner--spinner` (doc-config `tabs[0].storyId`) |
| 2 link-toky      | pass   | → `https://helvetia-toky.vercel.app?filter=spinner`                                                                              |
| 2 link-github    | pass   | → `https://github.com/helvetia-design/system/tree/main/packages/core/src/components/indicators/spinner`                          |

## Step 3 — prop/state mapping

| check                                         | result | evidence                                                                                                                                                                                                            |
| --------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3a props present, nothing extra               | pass   | every set: `show label` BOOLEAN:false, `label` TEXT:Label, `size` VARIANT:base, `label position` VARIANT:right = mapping (variation/inverted → splits, deactivated excluded); script rows axes/options/combinations |
| 3a naming                                     | pass   | property names and options lowercase; sets flat PascalCase, default bare; sub-labels `6193:560` Spinner, `6193:631` SpinnerInverted, `6199:239` SpinnerCircle, `6199:286` SpinnerCircleInverted = set names         |
| 3a state / component states                   | pass   | no `state` axis, no component-state axes (no pseudo-classes in code; `deactivated` excluded)                                                                                                                        |
| 3a text default per naming rule               | pass   | `label` = `Label` on all 4 sets (script rows `text default`)                                                                                                                                                        |
| 3a text bindings found vs expected            | pass   | `label` 4/4 per set (script rows `text binding`); TEXT `label` refs `show label#6198:0` + `label#6198:5`; order `inner` → `label` = DOM                                                                             |
| 3a no unbound consumer / bound generated text | pass   | `label` is the only TEXT per variant; aria-label not rendered                                                                                                                                                       |
| 3b.1 different layers → sets                  | pass   | Spinner `inner` › VECTOR `logo` vs SpinnerCircle `inner` › ELLIPSE `ring` + VECTOR `progress`                                                                                                                       |
| 3b.2 inverted → `…Inverted` sets              | pass   | `6199:315`, `6199:344`                                                                                                                                                                                              |
| 3b.3 over-500 split                           | pass   | n/a — 4 variants per set                                                                                                                                                                                            |
| 3c set count/names                            | pass   | 4 sets = `sets:`, each behind rule 1 or 2                                                                                                                                                                           |

## Step 4 — token and nested bindings

| check                                       | result | evidence                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 4a bound variables in `tokens:`, all remote | pass   | 22 bindings, 0 local: fills Logo/Color/Primary·Inverted, Label/Color/Primary·Inverted; strokes Circle/Primary·Inverted/Background·Progress; strokeWeight Circle/Thickness/MD·SM; width/height Logo/Size/MD·SM, Circle/Size/MD·SM; itemSpacing Label/Gap·GapBottom; fontSize Label/Typo/FontSize; fontStyle Label/Typo/FontWeight — all in `tokens:` |
| 4a stored paint = resolved value            | pass   | `resolveForConsumer` on every bound fill/stroke of the 16 variants: 0 mismatches                                                                                                                                                                                                                                                                    |
| 4a literals per `bind: false`               | pass   | `Baloise Create Text`/Regular, lineHeight 150 %, letterSpacing 0 %                                                                                                                                                                                                                                                                                  |
| 4a numeric bindings                         | pass   | script rows `numeric bindings` 0/0 on all 4 sets (`logo`/`ring`/`progress` follow the bound `inner` via SCALE constraints)                                                                                                                                                                                                                          |
| 4b nested instances                         | pass   | n/a — `nested: []`; 0 INSTANCE nodes in all 4 sets                                                                                                                                                                                                                                                                                                  |
| 4c icon slots / fixed icons                 | pass   | n/a — none in mapping; 0 instances, 0 INSTANCE_SWAP. Temporary instances: created 0, removed 0                                                                                                                                                                                                                                                      |
| 4d slots                                    | pass   | n/a — no `slots:`; 0 SLOT nodes                                                                                                                                                                                                                                                                                                                     |
| 4e interactions                             | pass   | no `state` → 0 expected; found 0 reactions on every variant of all 4 sets                                                                                                                                                                                                                                                                           |

## Step 5 — layout vs template (Grid `2766:309`, `ComponentInverted` `2766:320`)

| check                   | result | evidence                                                                                                                                                                                                                                                                                                              |
| ----------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5a outer dashed stroke  | pass   | all 4 sets: stroke var `…/13:7325` (Purple/5), w 2, dash [10,5], r 5 = template `2766:320`                                                                                                                                                                                                                            |
| 5a divider count        | pass   | each Grid: `divider-col` 1/1, `divider-row` 1/1 (`6193:623`, `6193:694`, `6199:278`, `6199:308`)                                                                                                                                                                                                                      |
| 5a divider geometry     | pass   | Spinner (899,1064 192×192): col `6193:627` x 995, h 192; row `6193:624` y 1160, w 192. SpinnerInverted (899,1404): `6193:698` x 995 / `6193:695` y 1500. SpinnerCircle (899,1744 112×112): `6199:282` x 955, h 112 / `6199:279` y 1800, w 112. SpinnerCircleInverted (899,2004): `6199:312` x 955 / `6199:309` y 2060 |
| 5a layer order          | pass   | every `Column + Box`: Column Labels, set, Grid                                                                                                                                                                                                                                                                        |
| 5a renders              | pass   | all visible, opacity 1; `divider-row` render bounds 192×2 / 112×2; `divider-col` seen in 6b                                                                                                                                                                                                                           |
| 5a styling vs template  | pass   | row LINE stroke `…/13:7325` w 2 dash [10,5] = `2781:271`; col RECTANGLE 0.01 wide, strokeLeftWeight 2, `…/13:7325`, dash [10,5] = `2801:293`                                                                                                                                                                          |
| 5b labels centred       | pass   | Spinner: `base` cx 947 = col 947, `sm` 1043 = 1043, `size` 995 = 995; `right` cy 1112 = row 1112, `bottom` 1208 = 1208; `label position` x 804 (lane edge), y 1040.5 = column values. SpinnerCircle: 927 / 983 / 955; rows 1772 / 1828. Inverted sets same offsets                                                    |
| 5c ordering             | pass   | first variant `size=base, label position=right` at 16,16 in all sets; base → sm, right → bottom                                                                                                                                                                                                                       |
| 5d inverted background  | pass   | SpinnerInverted / SpinnerCircleInverted fill var `…/20:255` = template `2766:320` fill (Alias/Surface/Primary)                                                                                                                                                                                                        |
| 5d checkpoint leftovers | pass   | `Sets` `6193:558`: 0 `review` nodes, 0 hidden (boolean-hidden `label` layers excluded); stacks Primary/Inverted/Circle/CircleInverted visible                                                                                                                                                                         |
| 5e variations structure | pass   | `Documentation` `6193:551`: `6193:552` Copy me → `6193:553` Variations → `6193:554` Anatomy → `6193:555` Measurements. Spinner preview 2/2, SpinnerCircle 2/2, none for Inverted; each `size=base`, `show label=true`, `label position` = caption, `label`=`Label`; overrides width+height only                       |

## Step 6 — snapshots and drawings

| check                       | result | evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 6a inputs                   | pass   | `test/spinner.visual.html` (basic, label, sizes, inverted, circle-variation) + 5 `*-Desktop-Chrome-linux.png`                                                                                                                                                                                                                                                                                                                                                                                                      |
| 6b grid lines visible       | pass   | screenshots `6193:561`, `6193:632`, `6199:240`, `6199:287`: outer dashed border, vertical and horizontal divider visible in each                                                                                                                                                                                                                                                                                                                                                                                   |
| 6c spinner-basic            | pass   | Spinner base/right: navy logo, no background                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 6c spinner-sizes            | pass   | `sm` is half of base (32 vs 64), navy                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 6c spinner-inverted         | pass   | SpinnerInverted base: white logo on navy                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 6c spinner-circle-variation | pass   | SpinnerCircle: grey ring, navy arc; sm smaller; CircleInverted: white ring (navy arc invisible on navy, same tokens as code; mapping notes)                                                                                                                                                                                                                                                                                                                                                                        |
| 6e Spinner · right          | pass   | `…6199:377` 113×64 (64+8+41): label right, vertically centred = `spinner-label` row 1; `Label` vs `Loading...` = default per naming rule                                                                                                                                                                                                                                                                                                                                                                           |
| 6e Spinner · bottom         | pass   | `…6199:391` 64×92 (64+4+24): label below, centred = `spinner-label` row 2                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 6e SpinnerCircle · right    | pass   | `…6199:436` 73×24 (24+8+41) = `spinner-circle-variation` 4th                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 6e SpinnerCircle · bottom   | pass   | `…6199:452` 41×52 (24+4+24), circle centred above label = `spinner-circle-variation` 5th                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 6f Anatomy                  | pass   | `diagram-area` `…6193:784` (54,1736 656×130); instance `…6216:256` 326–439, centre 382.5 vs area 382 ✓; dots at y 1752 ✓. marker-A `…6307:549` x 346 → dot centre 358 = `inner` centre 358 ✓; leader ends 1801.65 (1752 + 49.65) = `logo` render top 1805.65 − 4 ✓. marker-B `…6307:554` x 406.5 → centre 418.5 = label glyph centre 418.46 ✓; leader ends 1824.3 = glyph top 1828.3 − 4 ✓. Screenshot `6193:554`: A and B gaps equal; no overlaps                                                                 |
| 6f Measurements             | pass   | `stage` `…6193:811` (54,2154 656×354); Spinner `6193:812` 326–439 centre 382.5; bottom row Spinner (label bottom) `6220:655` + SpinnerCircle `6220:661` span 278–486, centre 382 ✓. Text box `6220:817` 398,2235 41×24 = label box ✓. 64px `6220:806` x 326 w 64 = `inner` ✓; 8px `6220:815` / gap `6223:834` 390–398 = inner right → label left ✓; 4px `6220:970` / gap `6223:972` y 2427–2431 = inner bottom → label top ✓; 24px `6220:979` x 462 w 24 = `ring` ✓. Screenshot of `stage`: no overlapping markers |

## Summary

- `fail`: none (6f Anatomy fixed by Repair iteration 2, confirmed in re-run 3).
- `not verified`: none.

## Repair log

### Iteration 1 — 23.11.2026

| Issue                                                                                            | Node                                                                     | Change                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 4a numeric `review` rows (`logo` / `ring` / `progress` sizes)                                    | —                                                                        | not a Figma fix: the shapes scale with the token-sized `inner` (constraints SCALE). `figma-check-set.figma.js` now skips layers that scale or stretch with their parent; re-run returns 0 rows on all 4 sets |
| Anatomy / Measurements markers off after the `Label` default (20px narrower) — found by the user | `diagram-area` `I6193:554;…;6193:784`, `stage` in `I6193:555;…;6193:809` | instance re-centred (x 262 → 272); marker A → 292, B leader re-sized to 4px above the label; measurement main group +10, text box 61 → 41 wide, leader 6 −10                                                 |

### Iteration 2 — 23.11.2026

| Fail                                             | Node                              | Change                                                                                                        |
| ------------------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 6f anatomy marker A leader 7.65px above the logo | `marker-A` `I6193:554;…;6307:549` | height 46 → 49.65: measured to the logo shape's visible top inside `inner` (`inner` has no fill), gap now 4px |
