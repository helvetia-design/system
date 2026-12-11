---
'@helvetia-design/core': major
---

**notification**: Status icons now match hint, toast and snackbar, and screen readers announce the severity.
**notification**: `default`, `info`, `success`, `warning` and `danger` are now dark like `ds-toast`: dark surface, white text, the state color on the icon and a left accent bar. The `outline-*` colors are unchanged.
**toast/hint/notification/card**: DS components placed inside these dark surfaces or a `primary` card (text, headings, links, lists, buttons, close, icons, dividers, accordions, spinners) now switch to their inverted look by themselves, so `inverted` is no longer needed there. A white card inside them, also inside a `primary` card, keeps its normal colors.
**card/notification**: In grey and colored cards and in `outline-*` notifications, the separators of lists, accordion lists and plain dividers are now primary instead of grey. Older browsers (before Chrome 111, Safari 18, Firefox 151) keep the light look unless you set `inverted`.
**text/icon**: `invalid` combined with `inverted`, or inside a dark surface, now uses a lighter red that stays readable on dark backgrounds.
**hint**: The hint panel is now dark like the toast, with the state icon beside the title and a × top right on desktop and touch. The drawer's full-width close button is gone.
**hint**: The info icon no longer shows a hover tooltip; it highlights on hover and keeps its accessible label. The `closeLabel` prop has no effect anymore, the × is translated automatically.
**hint/tooltip**: A hint attached to another element (`reference`) shows the same dark panel with a notch.
**hint/button**: A hint attached to a `disabledInteractive` button adds its state icon (info, success, warning or danger, in the state color) after the button label, and on touch viewports (mobile, tablet) or a touch tap a click on the element opens the hint as a drawer instead of the hover tooltip.
**toast**: Every toast now has a bottom border in its state color; a timed toast shows its progress bar there instead.
**toast/snackbar**: Danger toasts and toasts with an action stay until closed and always show the ×. Each state now has its own icon shape, danger being an octagon.
**toast**: Toasts now follow the width of a layout container instead of the full page. New `container` option (`default`, `fluid`, `compact`) on `dsToastController.create` and `ds-alert-container`, default `default`. The `detail-page`, `blog-page` and `wide` values never worked and are removed.
**snackbar**: Every snackbar now has a left border in its state color, and the title uses the regular text color. The collapsed mobile button is a square tile with a larger icon.
**button**: New `disabledInteractive` prop keeps a disabled-looking button focusable so a hint can explain why.
**button**: New `setFocus()` method focuses the inner native button or link.
