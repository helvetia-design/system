# Component status

All `ds-*` components, ordered by nesting level: level 0 renders no other `ds-*` component, level
_n_ nests components up to level _n−1_. Within a level: by category, then name. Sub-elements of a
family (e.g. `ds-tab`, `ds-card-title`) belong to their parent row.

- **Figma:** in the Figma Components library — Workflow D finished. `ds-figma-measurements` sets it
  when the human approves its section
- **Material gap:** gap analysis against Angular Material done (`ds-material-gap`, report in
  `docs/plans/components/<name>-material-gap.md`). The skill sets it when the report is written
- **App Pattern gap:** gap analysis against the Figma App Pattern Library done

Legend: ✅ done · ⬜ open

| Level | Component         | Category   | Nested                                                                    | Figma | Material gap | App Pattern gap |
| ----- | ----------------- | ---------- | ------------------------------------------------------------------------- | ----- | ------------ | --------------- |
| 0     | `ds-link`         | Actions    | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-checkbox`     | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-form`         | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-label`        | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-number-input` | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-phone-input`  | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-radio`        | Forms      | –                                                                         | ✅    | ⬜           | ⬜              |
| 0     | `ds-select`       | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-slider`       | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-textarea`     | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-time-input`   | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-toggle`       | Forms      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-progress-bar` | Indicators | –                                                                         | ✅    | ⬜           | ⬜              |
| 0     | `ds-spinner`      | Indicators | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-brand-icon`   | Media      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-icon`         | Media      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-logo`         | Media      | –                                                                         | ✅    | ⬜           | ⬜              |
| 0     | `ds-picture`      | Media      | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-shape`        | Media      | –                                                                         | ✅    | ⬜           | ⬜              |
| 0     | `ds-sheet`        | Overlays   | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-tooltip`      | Overlays   | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-container`    | Structure  | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-content`      | Structure  | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-divider`      | Structure  | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-grid`         | Structure  | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-heading`      | Structure  | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-root`         | Structure  | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-stack`        | Structure  | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-table`        | Structure  | –                                                                         | ⬜    | ⬜           | ⬜              |
| 0     | `ds-text`         | Structure  | –                                                                         | ⬜    | ⬜           | ⬜              |
| 1     | `ds-button`       | Actions    | `ds-brand-icon`, `ds-icon`, `ds-spinner`, `ds-tooltip`                    | ⬜    | ⬜           | ⬜              |
| 1     | `ds-datepicker`   | Forms      | `ds-icon`                                                                 | ⬜    | ⬜           | ⬜              |
| 1     | `ds-input`        | Forms      | `ds-icon`, `ds-spinner`                                                   | ⬜    | ⬜           | ⬜              |
| 1     | `ds-segment`      | Forms      | `ds-icon`                                                                 | ⬜    | ⬜           | ⬜              |
| 1     | `ds-badge`        | Indicators | `ds-icon`                                                                 | ⬜    | ⬜           | ⬜              |
| 1     | `ds-app-navbar`   | Navigation | `ds-icon`                                                                 | ⬜    | ⬜           | ⬜              |
| 1     | `ds-pagination`   | Navigation | `ds-icon`                                                                 | ⬜    | ⬜           | ⬜              |
| 1     | `ds-steps`        | Navigation | `ds-icon`                                                                 | ✅    | ⬜           | ⬜              |
| 1     | `ds-tabs`         | Navigation | `ds-icon`                                                                 | ⬜    | ⬜           | ⬜              |
| 1     | `ds-accordion`    | Structure  | `ds-icon`                                                                 | ⬜    | ⬜           | ⬜              |
| 1     | `ds-app-footer`   | Structure  | `ds-divider`, `ds-icon`, `ds-logo`                                        | ⬜    | ⬜           | ⬜              |
| 2     | `ds-close`        | Actions    | `ds-button`, `ds-tooltip`                                                 | ⬜    | ⬜           | ⬜              |
| 2     | `ds-counter`      | Forms      | `ds-button`                                                               | ⬜    | ⬜           | ⬜              |
| 2     | `ds-file-upload`  | Forms      | `ds-button`, `ds-content`, `ds-icon`, `ds-spinner`, `ds-stack`            | ⬜    | ⬜           | ⬜              |
| 2     | `ds-card`         | Structure  | `ds-button`, `ds-heading`                                                 | ⬜    | ⬜           | ⬜              |
| 2     | `ds-carousel`     | Structure  | `ds-icon`, `ds-pagination`                                                | ⬜    | ⬜           | ⬜              |
| 2     | `ds-data`         | Structure  | `ds-button`                                                               | ⬜    | ⬜           | ⬜              |
| 2     | `ds-list`         | Structure  | `ds-accordion`, `ds-icon`                                                 | ⬜    | ⬜           | ⬜              |
| 3     | `ds-tag`          | Indicators | `ds-close`                                                                | ⬜    | ⬜           | ⬜              |
| 3     | `ds-alert`        | Overlays   | `ds-brand-icon`, `ds-button`, `ds-close`, `ds-icon`                       | ⬜    | ⬜           | ⬜              |
| 3     | `ds-drawer`       | Overlays   | `ds-close`                                                                | ⬜    | ⬜           | ⬜              |
| 3     | `ds-modal`        | Overlays   | `ds-close`                                                                | ⬜    | ⬜           | ⬜              |
| 3     | `ds-notification` | Overlays   | `ds-close`                                                                | ⬜    | ⬜           | ⬜              |
| 3     | `ds-popup`        | Overlays   | `ds-close`                                                                | ⬜    | ⬜           | ⬜              |
| 4     | `ds-hint`         | Indicators | `ds-button`, `ds-close`, `ds-drawer`, `ds-icon`, `ds-popup`, `ds-tooltip` | ⬜    | ⬜           | ⬜              |
