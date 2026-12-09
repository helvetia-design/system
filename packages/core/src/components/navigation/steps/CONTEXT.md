# Steps (ds-steps)

A stepped interface in two modes. **Panels mode** is a `tablist`: `ds-step` children are tabs,
`ds-step-panel` children are their panels, and `value` says which one is selected. **Navigation
mode** is a `nav` landmark around an `<ol>`: each `ds-step` holds a slotted `<a>` to another page,
and the current step comes from `aria-current="step"` on that link. The mode is derived — no
`ds-step-panel` children means navigation mode (`isNavigation()` in `steps.tsx`).

`ds-step` and `ds-step-panel` are sub-components: no Storybook page of their own, documented
under Steps. `ds-substep` is one too.

## Family

| Tag             | Role                                                                |
| --------------- | ------------------------------------------------------------------- |
| `ds-steps`      | Coordinates the family. Owns mode, layout, color, the current step. |
| `ds-step`       | One step: circle, label or slotted link, connector.                 |
| `ds-step-panel` | The content of one step in panels mode.                             |
| `ds-substep`    | A row under the current step. Vertical navigation mode only.        |

`ds-steps` writes `index`, `last`, `selected`, `navigation`, `vertical` and `activeIndex` onto its
`ds-step` children through `@internal` props, using `directChildren` — direct children only.
`ds-substep` is outside that mechanism on purpose; see
[ADR-0044](../../../../../../docs/adr/0044-substeps-are-an-uncoordinated-sub-component.md).

## Language

**Substep**:
A row nested under a step, holding arbitrary content — a link, plain text, whatever the consumer
slots in. It has no circle, no number, and no `done`, `invalid` or `disabled` state: it is not a
step and does not count as one. Substeps show only under the step the user is on, and only in a
vertical navigation steplist.
_Avoid_: subnav, child step, sub-navigation, sub-step

**Current**:
The state of the one substep the user is on, set by the consumer with the `current` prop. Said of
substeps only. A step is **selected** (panels mode, driven by `value`) or **the current step**
(navigation mode, driven by `aria-current="step"` on its link); a substep is neither of those, and
`current` is not enforced to be unique.
_Avoid_: active, selected (both already mean a step's `value` selection here)

## Current step in navigation mode

`updateChildren()` finds the current step with `querySelector(':scope > [aria-current]')` on each
step — the step's **own** link, not any descendant. The scope matters: a `ds-substep[current]`
reflects `aria-current="true"`, and an unscoped query would make the step containing it the
current page. `watchSubtree(this.el, ['aria-current', 'hidden'])` re-runs the scan when the
consumer's router moves the attribute. If no step has it, `ds-steps` warns once.

## Substeps

```html
<ds-steps vertical label="Application">
  <ds-step name="personal">
    <a href="/personal">Personal data</a>
  </ds-step>
  <ds-step name="coverage">
    <a href="/coverage" aria-current="step">Coverage</a>
    <ds-substep slot="substep" current><a href="#vehicle">Vehicle</a></ds-substep>
    <ds-substep slot="substep"><a href="#driver">Driver</a></ds-substep>
  </ds-step>
</ds-steps>
```

`ds-step` renders `<ul part="substeps">` around the `substep` slot and hides it unless the step is
selected, so showing and hiding needs no JS and works at any depth. The wrapper is not rendered at
all when nothing is slotted, which keeps the existing variants' markup and snapshots unchanged.

Grouped, when the list is long enough to collapse (ADR-0042 — `ds-accordion-list` is the
expandable list row):

```html
<ds-substep slot="substep" marker="none">
  <ds-accordion-list>
    <span slot="summary">Vehicle</span>
    <ds-substep slot="content" current><a href="#brand">Brand</a></ds-substep>
    <ds-substep slot="content"><a href="#model">Model</a></ds-substep>
  </ds-accordion-list>
</ds-substep>
```

The outer `ds-substep` is the list row and carries `marker="none"` so the accordion's own marker
is the only one. The inner ones are not direct children of the `ds-step`, so they render without
`role="listitem"` rather than as list items outside a list.

## Layout

A vertical navigation step is a two-column grid: circle in column 1, slotted link in column 2 of
row 1, substep wrapper spanning row 2. Row 1 keeps the circle and the link centered on each
other, so a step without substeps lays out exactly as before. The substep marker aligns with the
vertical connector line that `ds-steps` draws at `--_steps-circle-size / 2`; the substep text
aligns with the step label in column 2.

The horizontal connector in `ds-step` is hidden in vertical mode — `ds-steps` draws one
continuous line with `#steplist::before` instead, which is why a step growing taller for its
substeps does not break the line.
