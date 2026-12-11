# tag-group → Figma validation

**Verdict: `pass`** (01.12.2026, Phase 4, run 1). Wrapping sub-component of `ds-tag`; checked with the owner's run (`../tag.figma-validation.md`).

Node: `TagGroup` (7060:1478, single COMPONENT), stack 7050:1560 in `Tag Documentation` (7050:1478).

- **Script:** `figma-check-set.mjs` row `TagGroup | node | fail | not found` is a script limit (it reads only `COMPONENT_SET`s; `TagGroup` has no variant axes and is a single `COMPONENT`, like `Tooltip`). Evidence by hand below.
- **3a names:** `TagGroup` flat PascalCase; sub-label `TagGroup` = set name; no props (mapping `props: []`).
- **4b nested:** 3 × `Tag` default variant (`size=base, color=base`), main key = `Tag` set (65392fba…), not exposed.
- **4d slot:** SLOT `tags#7060:0` (name `tags`), preferred `Tag` set, default fill 3 × `Tag` with texts `Tag 1`, `Tag 2`, `Tag 3` set through the text property; gap bound to `🧩 Component/Tag/Group/Gap`.
- **5 layout:** one component, no axes → no row/column labels, no grid (like `Tooltip`); `Column + Box` padding 16, stack visible, no `review` frame left.
- **6 snapshots:** no `tag-group` visual case → `not verified` is not raised (the family has no snapshot for it).

## Repair log

(none)
