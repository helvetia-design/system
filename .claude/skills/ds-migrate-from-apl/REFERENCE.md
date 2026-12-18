# ds-migrate-from-apl — reference

Lookup tables for step 3 of [SKILL.md](SKILL.md). Starting points, not verdicts: confirm the
target component's props, slots and events in its own `CONTEXT.md` and Storybook page before
promising a consumer anything.

## Angular Material → design system

APL composes Angular Material. Most of the translation work is this table.

| Angular Material                 | Design system                                        | Watch for                                                                                                                                                                                                                                                         |
| -------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MatSnackBar`                    | `ds-snackbar`, opened through `dsSnackbarController` | The alert takes a `heading` and a `message`; Material's single string maps to `message`                                                                                                                                                                           |
| A passive, self-dismissing toast | `ds-toast`, through `dsToastController`              | Pick by intent: the snackbar carries an action, the toast does not                                                                                                                                                                                                |
| `MatDialog`                      | `ds-modal`                                           | Focus trap and dismissal are the design system's; do not reimplement them                                                                                                                                                                                         |
| `MatBottomSheet`                 | `ds-sheet`                                           |                                                                                                                                                                                                                                                                   |
| `MatSidenav`, `MatDrawer`        | `ds-drawer`                                          |                                                                                                                                                                                                                                                                   |
| `MatMenu`, `MatMenuItem`         | `ds-menu`, `ds-menu-item`                            | Bind the trigger with `trigger` or `data-menu="<menu id>"`; give a `ds-button` trigger `icon-right="caret-down"` (the APL trigger shows a caret, it turns on its own while open); nest a `ds-menu` in the item's `submenu` slot for `matMenuTriggerFor` sub-menus |
| `MatTooltip`                     | `ds-tooltip`                                         |                                                                                                                                                                                                                                                                   |
| `MatCheckbox`                    | `ds-checkbox`                                        |                                                                                                                                                                                                                                                                   |
| `MatRadioButton`                 | `ds-radio`                                           |                                                                                                                                                                                                                                                                   |
| `MatSlideToggle`                 | `ds-toggle`                                          |                                                                                                                                                                                                                                                                   |
| `MatButtonToggle` group          | `ds-segment`                                         |                                                                                                                                                                                                                                                                   |
| `MatSelect`, `MatAutocomplete`   | `ds-select`                                          | Verify whether the search/typeahead behaviour the APL component relied on exists                                                                                                                                                                                  |
| `MatFormField` + `MatInput`      | `ds-input` with `ds-label` and `ds-hint`             | The field wrapper is gone; label and hint are their own components                                                                                                                                                                                                |
| `MatDatepicker`                  | `ds-datepicker`                                      |                                                                                                                                                                                                                                                                   |
| `MatSlider`                      | `ds-slider`                                          |                                                                                                                                                                                                                                                                   |
| `MatChip`                        | `ds-tag`                                             |                                                                                                                                                                                                                                                                   |
| `MatBadge` (a directive)         | `ds-badge` (an element)                              | Model difference — see `ds-material-gap`                                                                                                                                                                                                                          |
| `MatProgressBar`                 | `ds-progress-bar`                                    |                                                                                                                                                                                                                                                                   |
| `MatProgressSpinner`             | `ds-spinner`                                         |                                                                                                                                                                                                                                                                   |
| `MatStepper`                     | `ds-steps`                                           |                                                                                                                                                                                                                                                                   |
| `MatTabGroup`                    | `ds-tabs`                                            |                                                                                                                                                                                                                                                                   |
| `MatPaginator`                   | `ds-pagination`                                      |                                                                                                                                                                                                                                                                   |
| `MatExpansionPanel`              | `ds-accordion`                                       |                                                                                                                                                                                                                                                                   |
| `MatTable`                       | `ds-table`                                           |                                                                                                                                                                                                                                                                   |
| `MatCard`                        | `ds-card`                                            |                                                                                                                                                                                                                                                                   |
| `MatList`                        | `ds-list`                                            |                                                                                                                                                                                                                                                                   |
| `MatDivider`                     | `ds-divider`                                         |                                                                                                                                                                                                                                                                   |
| `MatToolbar`                     | `ds-app-navbar`                                      |                                                                                                                                                                                                                                                                   |
| `MatGridList`                    | `ds-grid`                                            |                                                                                                                                                                                                                                                                   |
| `MatButton` and friends          | `ds-button`, `ds-link`, `ds-close`                   | Pick by semantics, not by looks: a navigation is a link, a dismissal is `ds-close`                                                                                                                                                                                |
| `MatIcon`                        | `ds-icon`                                            | Resolves **registered** names from the design system config. An unregistered name renders nothing                                                                                                                                                                 |
| `MatRipple`, `MatSort`           | —                                                    | No equivalent and none planned                                                                                                                                                                                                                                    |

## Which APL component becomes which

There is no inventory in this repository, deliberately: the mapping is specific to the consuming
organisation. A repo that has one declares it as `apl.map` in `ds-context.json` and keeps the
document itself in that repo. Read it if it is there; if it is not, do step 2 of the skill from
first principles.

## Patterns that repeat

- **A family of tags becomes slots.** `<x>`, `<x-title>`, `<x-data>`, `<x-button>` collapses into
  one element with a default slot and named ones. Name slots after their role (`action`), not after
  the tag they replace (`button`).
- **A style `@Input` becomes a CSS hook.** `maxWidth`, `padding`, `align` and friends are not props.
  Expose the element that needs sizing as a `part`, or accept a `--mod-*` custom property.
- **Custom properties cross the slot boundary.** Setting `--mod-*` on the element that contains a
  `<slot>` reaches a slotted design system component through the flattened tree — no `::slotted()`
  needed. That is how a slotted control is made to fill its container without the host owning its
  colours, radius or focus ring.
- **`::slotted()` cannot reach inside.** Anything the APL component did to the _internals_ of its
  children is now the consumer's, written against the slotted component's `part`s and documented
  on the Storybook page.
- **A `@Input` default is not a design decision.** Match the value to a token. Where no token
  matches, say so in the brief rather than hard-coding the legacy pixel.
- **The theme is the source of truth.** APL's base SCSS predates the current brand; only the themed
  values are a target.
