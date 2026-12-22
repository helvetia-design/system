# Ticket format: APL → DS transformation

The Jira description `ds-apl-gap` drafts and `ds-apl-transform` posts. Part 1 fits on one screen;
Part 2 holds everything an agent needs to build it with `ds-feature`. Write it in English.

- **Title**: `<APL name> (APL) → ds-<name>: <the change>`, for example
  `Bottom Sheet (APL) → ds-drawer: add heading prop and slot`. Several DS components:
  `Tabs (APL) → ds-tabs, ds-segmented-control: <the change>`.
- **Component links** sit right under the heading, so a reader jumps to both components first.
  Storybook: `https://helvetia-design.vercel.app/?path=/docs/<id>`, where `<id>` is the
  component's Overview page in `https://helvetia-design.vercel.app/index.json` (the drawer's is
  `components-overlays-drawer-drawer--drawer`); check that the id is in the index. Source:
  `https://github.com/helvetia-design/system/tree/main/packages/core/src/components/<category>/<name>`.
  Link text stays plain: Jira drops the link around inline code (``[`ds-drawer`](…)``). Several
  DS components: a Storybook and a source link for each.
- **Screenshots** sit under the links: a two-column table, the APL example on the left, the DS
  Basic story on the right, both at 390 px, so the reader sees which component it is before
  clicking anything. One row per DS component, beside the APL variant it covers. Take them with
  `scripts/apl-shots.mjs`; `ds-apl-transform` uploads and embeds them (markdown can't hold Jira media, so that write is HTML).
- **Labels**: `DS` for work in `packages/core`. Drop `Angular` and `DS-Extensions` when nothing is
  built in the Angular extensions.

```markdown
# <APL name> (APL) → `ds-<name>` (DS): transformation plan

**Components:** [APL <APL name>](<demo page URL>) · [DS ds-<name> in Storybook](<Storybook docs URL>) · [DS source](<GitHub source folder URL>)

| APL: <APL name> (example "<example title>", mobile) | DS: ds-<name> (Basic story, mobile) |
| --------------------------------------------------- | ----------------------------------- |
| ![](apl.png)                                        | ![](ds.png)                         |

## Part 1: Summary for approval

**Decision.** <What happens in two sentences: rebuilt or not, what the DS component gains.>

**Why.** <What the DS component already covers, and the one gap that justifies the new rows.>

**Naming.** <Only if the names mislead: the APL name, the DS name, and the DS component that is
easily confused with it.>

**Variants.** <Only with more than one DS component: which covers which APL variant, and why.>

| APL variant (example)   | DS component and variant      | Status                               |
| ----------------------- | ----------------------------- | ------------------------------------ |
| `<variant>` ("<title>") | `ds-<name>` `<variant="...">` | ✅ exists / 🆕 new / ❌ out of scope |

| APL (`<selector>` / `<Material service>`) | DS (`ds-<name>`)           | Status                               | Why        |
| ----------------------------------------- | -------------------------- | ------------------------------------ | ---------- |
| `<input or output>`                       | `<prop, event, slot or —>` | ✅ exists / 🆕 new / ❌ out of scope | <one line> |

**Approve:** ☐ Plan fits ☐ Changes needed

---

## Part 2: Implementation details

**Playbook:** `ds-feature` (additive, minor). <Breaking: say so and why.>

### API

### Rendering

### Accessible name, focus and keyboard

### Tokens

### Tests (TDD)

### Docs

<Include the migration note: APL name → DS name, with this table.>

### Wrappers, Figma, changeset

---

## References

- Legacy reference (APL): <demo page URL>
- <Every link the replaced description held: Figma tickets, related issues>
```
