# Component status

All `ds-*` components, split into two tables. Website table: by web usage (high first), then ⭐ PoC  
first, then nesting level, then name. Other table: by nesting level, then ⭐ PoC first. Level 0  
renders no other `ds-*` component, level _n_ nests components up to level _n−1_. Sub-elements of a  
family (e.g. `ds-tab`, `ds-card-title`) belong to their parent row.

- **Status:**
  - **Figma:** in the Figma Components library — the `figma` playbook finished. `ds-figma-docs` sets  
    it when the human approves its section
  - **Material + App Gap:** gap analysis against Angular Material (`ds-component-material-gap`, report in  
    `docs/plans/components/<name>-material-gap.md`) and against the Figma App Pattern Library both  
    done
  - **CMS:** the component works on CMS pages in the mode of the CMS column
- **CSS KB:** minified CSS of the family, measured 2026-12-04. Web components:  
  all `.host.css` in `dist/collection` (each includes the 0.5 KB shadow-root reset);  
  CSS-only: the compiled `.style.scss`
- **Web usage:** average instances per page on baloise.be + helvetia.de (20 pages: 10 `/nl/prive`, 10  
  `/de/privatkunden`, rendered DOM, `bal-*` mapped to `ds-*`, measured 2026-12-04). `ds-list` counts  
  list items, `ds-accordion` counts accordion list items, `ds-button` includes card buttons. `ds-icon`  
  = `bal-icon` (UI glyphs); `ds-brand-icon` = DAM pictogram `<img>`s (only on overview pages).  
  – = not used
- **CMS:** how the component reaches CMS / plain-HTML pages (ADR-0042, ADR-0043). 🟢 **CSS-first** —  
  has a `.style.scss`, usable as `<tag class="ds-*">` without JavaScript; 🟢 **Scoped** — scoped SSR  
  via `ssrSerializeShadowRoot`; 👻 **Shadow DOM** — stays declarative shadow DOM (complex, uses a lib  
  internally, or under 5 uses per page), listed in `packages/core/ssr.mjs`

Legend: ✅ done · ⬜ open · ⭐ in the upcoming CMS PoC

## Website-relevant or in the PoC

| Level | Component                    | Category   | Nested                                                 | Status                                           | CSS KB | Web usage | CMS           |
| ----- | ---------------------------- | ---------- | ------------------------------------------------------ | ------------------------------------------------ | ------ | --------- | ------------- |
| 0     | ⭐ `ds-heading`              | Structure  | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 14.5   | 81        | 🟢 CSS-first  |
| 0     | ⭐ `ds-icon`                 | Media      | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 4.2    | 79        | 🟢 Scoped     |
| 2     | ⭐ `ds-list`                 | Structure  | `ds-accordion`, `ds-icon`                              | ⬜ / ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 17.5   | 50        | 🟢 CSS-first  |
| 1     | `ds-accordion`               | Structure  | `ds-icon`                                              | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 50.2   | 2         | 🟢 Scoped     |
| 1     | ⭐ `ds-accordion-list`       | Structure  | `ds-icon`                                              | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 50.2   | 11        | 🟢 Scoped     |
| 0     | ⭐ `ds-text`                 | Structure  | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 6.2    | 10        | 🟢 CSS-first  |
| 2     | `ds-card`                    | Structure  | `ds-button`, `ds-heading`                              | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 35.5   | 10        | 🟢 CSS-first  |
| 1     | ⭐ `ds-button`               | Actions    | `ds-brand-icon`, `ds-icon`, `ds-spinner`, `ds-tooltip` | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 39.0   | 9         | 🟢 CSS-first  |
| 0     | ⭐ `ds-stack`                | Structure  | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 28.8   | 8         | 🟢 CSS-first  |
| 0     | ⭐ `ds-brand-icon`           | Media      | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 6.8    | 7         | 🟢 Scoped     |
| 2     | `ds-close`                   | Actions    | `ds-button`, `ds-tooltip`                              | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 6.1    | 4         | 🟢 Scoped     |
| 3     | `ds-tag`                     | Indicators | `ds-close`                                             | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 12.3   | 3         | 🟢 Scoped     |
| 0     | `ds-logo`                    | Media      | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 2.5    | 2         | 🟢 Scoped     |
| 1     | `ds-tabs`                    | Navigation | `ds-icon`                                              | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 24.7   | 2         | 👻 Shadow DOM |
| 3     | `ds-popup`                   | Overlays   | `ds-close`                                             | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 3.4    | 2         | 👻 Shadow DOM |
| 2     | ⭐ `ds-carousel`             | Structure  | `ds-icon`, `ds-pagination`                             | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 11.3   | 1         | 👻 Shadow DOM |
| 0     | `ds-root`                    | Structure  | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | –      | 1         | 🟢 Scoped     |
| 0     | `ds-shape`                   | Media      | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 2.8    | 1         | 🟢 Scoped     |
| 1     | `ds-input`                   | Forms      | `ds-icon`, `ds-spinner`                                | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 11.7   | 1         | 🟢 Scoped     |
| 2     | `ds-data`                    | Structure  | `ds-button`                                            | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 8.5    | &lt;1     | 🟢 Scoped     |
| 3     | `ds-modal`                   | Overlays   | `ds-close`                                             | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 5.2    | &lt;1     | 👻 Shadow DOM |
| 0     | ⭐ `ds-grid`                 | Structure  | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 20.9   | –         | 🟢 CSS-first  |
| 0     | ⭐ `ds-link`                 | Actions    | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 4.7    | –         | 🟢 CSS-first  |
| 0     | ⭐ `ds-picture`              | Media      | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 0.4    | –         | 🟢 CSS-first  |
| 1     | ⭐ `ds-pagination`           | Navigation | `ds-icon`                                              | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 51.3   | –         | 👻 Shadow DOM |
| 0     | `ds-container`               | Structure  | –                                                      | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 0.7    | –         | 🟢 CSS-first  |
| 0     | `ds-content`                 | Structure  | –                                                      | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 28.9   | –         | 🟢 Scoped     |
| 0     | `ds-divider`                 | Structure  | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 4.0    | –         | 🟢 CSS-first  |
| 0     | `ds-spinner`                 | Indicators | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 5.7    | –         | 🟢 Scoped     |
| 0     | `ds-table`                   | Structure  | –                                                      | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 5.5    | –         | 🟢 CSS-first  |
| 0     | `ds-tooltip`                 | Overlays   | –                                                      | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 5.4    | –         | 🟢 Scoped     |
| 1     | `ds-badge`                   | Indicators | `ds-icon`                                              | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 7.6    | –         | 🟢 Scoped     |
| 3     | `ds-alert` (toast, snackbar) | Overlays   | `ds-brand-icon`, `ds-button`, `ds-close`, `ds-icon`    | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 24.0   | –         | 👻 Shadow DOM |
| 3     | `ds-notification`            | Indicators | `ds-close`                                             | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS      | 24.5   | –         | 🟢 CSS-first  |

## Not website-relevant, not in the PoC

| Level | Component         | Category   | Nested                                                                    | Status                                      | CSS KB | Web usage | CMS           |
| ----- | ----------------- | ---------- | ------------------------------------------------------------------------- | ------------------------------------------- | ------ | --------- | ------------- |
| 0     | `ds-area-chart`   | Charts     | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | –      | –         | 👻 Shadow DOM |
| 0     | `ds-bar-chart`    | Charts     | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | –      | –         | 👻 Shadow DOM |
| 0     | `ds-line-chart`   | Charts     | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 30.7   | –         | 👻 Shadow DOM |
| 0     | `ds-checkbox`     | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 26.4   | –         | 🟢 CSS-first  |
| 0     | `ds-form`         | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 14.7   | –         | 🟢 CSS-first  |
| 0     | `ds-label`        | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 5.8    | –         | 🟢 CSS-first  |
| 0     | `ds-number-input` | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 11.7   | –         | 👻 Shadow DOM |
| 0     | `ds-phone-input`  | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 23.5   | –         | 👻 Shadow DOM |
| 0     | `ds-radio`        | Forms      | –                                                                         | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 24.9   | –         | 🟢 CSS-first  |
| 0     | `ds-select`       | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 53.8   | –         | 👻 Shadow DOM |
| 0     | `ds-slider`       | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 17.5   | –         | 👻 Shadow DOM |
| 0     | `ds-textarea`     | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 12.0   | –         | 🟢 CSS-first  |
| 0     | `ds-time-input`   | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 2.4    | –         | 🟢 CSS-first  |
| 0     | `ds-toggle`       | Forms      | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 15.1   | –         | 🟢 CSS-first  |
| 0     | `ds-progress-bar` | Indicators | –                                                                         | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 3.5    | –         | 🟢 Scoped     |
| 0     | `ds-sheet`        | Overlays   | –                                                                         | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 2.1    | –         | 👻 Shadow DOM |
| 1     | `ds-datepicker`   | Forms      | `ds-icon`                                                                 | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 49.1   | –         | 👻 Shadow DOM |
| 1     | `ds-segment`      | Forms      | `ds-icon`                                                                 | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 18.3   | –         | 👻 Shadow DOM |
| 1     | `ds-steps`        | Navigation | `ds-icon`                                                                 | ✅ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 15.2   | –         | 👻 Shadow DOM |
| 1     | `ds-app-navbar`   | Navigation | `ds-icon`                                                                 | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 34.4   | 1         | 👻 Shadow DOM |
| 1     | `ds-app-footer`   | Structure  | `ds-divider`, `ds-icon`, `ds-logo`                                        | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 10.1   | 1         | 👻 Shadow DOM |
| 2     | `ds-counter`      | Forms      | `ds-button`                                                               | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 11.3   | –         | 👻 Shadow DOM |
| 2     | `ds-file-upload`  | Forms      | `ds-button`, `ds-content`, `ds-icon`, `ds-spinner`, `ds-stack`            | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 17.1   | –         | 👻 Shadow DOM |
| 3     | `ds-drawer`       | Overlays   | `ds-close`                                                                | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 2.9    | –         | 👻 Shadow DOM |
| 4     | `ds-hint`         | Indicators | `ds-button`, `ds-close`, `ds-drawer`, `ds-icon`, `ds-popup`, `ds-tooltip` | ⬜ Figma<br>⬜ Material + App Gap<br>⬜ CMS | 6.9    | –         | 🟢 Scoped     |
