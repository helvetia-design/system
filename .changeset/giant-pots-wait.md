---
'@helvetia-design/core': minor
---

**core**: Fix ARIA semantics of composite widgets

- **counter**: Name the control group after its label and announce value changes politely
- **select**: Expose `aria-describedby`, `aria-invalid` and `aria-required` on the combobox
- **phone-input**: Move the combobox role and `aria-activedescendant` to the country filter input so arrow-key navigation is announced
- **datepicker**: Mark dates outside min, max or allowed dates with `aria-disabled`
- **steps**: Announce completed and error states of a step with translated, visually hidden text
- **card**: Remove the `banner` and `contentinfo` landmark roles from card header and actions
- **carousel**: Label slides and the region with a translated "Slide x of y" instead of falling back to "Previous item"
- **accordion**: Render the toggle button as a sibling of the summary slot so slotted links and inputs are real controls. `[part="summary"]` is no longer the button, target the inner `button` for `aria-expanded` and disabled state
- **tooltip**: A tooltip whose text matches its trigger's accessible name is now visual-only for assistive tech (no `aria-describedby`, stays `aria-hidden="true"`), so the name is no longer announced twice. Fixes icon-only `ds-button`, `ds-counter`, `ds-close` and `ds-hint`
- **tooltip**: Visibility is now keyed on the `data-presented` host attribute instead of `aria-hidden="false"`. Consumers styling a shown tooltip should target `[data-presented]`
- **select**: Hide the options of the closed dropdown from assistive tech until it is opened
- **button**: The hidden loading announcement no longer reads as an empty "status" for screen readers
