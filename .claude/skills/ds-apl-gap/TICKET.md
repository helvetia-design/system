# Ticket format: APL → DS transformation

The Jira description `ds-apl-gap` drafts and `ds-apl-transform` posts. Part 1 fits on one screen;
Part 2 holds everything an agent needs to build it with `ds-feature`. Write it in English.

- **Title**: `<APL name> (APL) → ds-<name>: <the change>`, for example
  `Bottom Sheet (APL) → ds-drawer: add heading prop and slot`.
- **Labels**: `DS` for work in `packages/core`. Drop `Angular` and `DS-Extensions` when nothing is
  built in the Angular extensions.

```markdown
# <APL name> (APL) → `ds-<name>` (DS): transformation plan

## Part 1: Summary for approval

**Decision.** <What happens in two sentences: rebuilt or not, what the DS component gains.>

**Why.** <What the DS component already covers, and the one gap that justifies the new rows.>

**Naming.** <Only if the names mislead: the APL name, the DS name, and the DS component that is
easily confused with it.>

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
