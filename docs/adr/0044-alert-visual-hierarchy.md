# 44. Alert visual hierarchy: dark toast, shared state icons, reference-mode hint

Package: `packages/core`, `packages/assets`, `packages/tokens`

Date: 2026-12-06

## Status

Accepted

## Context

Toast, snackbar and hint carried state through color alone, each with its own icon names, so they
read as one flat family and failed "never rely on color". Errors vanished on a timer, the hint
could not describe a disabled control, and a hint's text could not reach a `ds-button`'s inner
native button (an `aria-describedby` ID reference cannot cross a shadow root). Spec:
`docs/plans/components/alerts-brief.md` (gate decisions G1–G10).

## Decision

- **Toast is always dark** (brand primary-6, so brown in OrangeVacations — accepted, G1), white
  text, light state-tone icon and progress bar, inverted action and close. Snackbar and hint stay
  calm: grey-1 surface, dark state color on title and icon (G4).
- **Shared shape icons and state words.** `overlays/alert/alert-state.ts` maps info / success /
  warning / danger to `info-circle` / `check-circle` / `alert-triangle` / `alert-octagon` (new
  asset). `alert-state.i18n.ts` holds the localised state word that prefixes announcements and
  non-info hint trigger names (G5, G8). `primary` is the deprecated alias of `info`.
- **Errors persist (G2).** A danger toast, and any toast with an action, never auto-closes and
  always shows ×. Live regions fill only after load so insertion is announced; `role="alert"` is
  for danger only.
- **Hint `reference` mode (G3, G6).** `ds-hint` can describe an external element instead of
  rendering its own trigger. It reuses `ds-tooltip` (already 1.4.13-compliant: hoverable,
  persistent, Escape without moving focus) rather than `ds-popup`, which forces `aria-haspopup`
  and focuses its panel. Text only: links and buttons need the default icon trigger. A click
  listener covers iOS, which neither focuses nor hovers on tap. `ds-tooltip` gains a public
  `arrow` prop (copy of `ds-popup`'s), so both hint modes share one notched surface and a
  drop-shadow that follows the notch.
- **`ds-button.disabledInteractive` (G7, G10)** replaces `disabled` where the control must stay
  reachable: it looks disabled, stays focusable and hoverable, announces `aria-disabled`, and
  blocks `dsClick`, submit/reset and navigation; the native `click` still bubbles (listen to
  `dsClick`). It is used instead of `disabled` because a `<ds-button disabled>` host is a disabled
  form-associated element, and browsers then drop all mouse events (click, hover) on it. Setting
  both stays valid for keyboard and assistive technology only.
- **`ds-button.a11yDescription` is the cross-shadow description mechanism.** The text renders in
  the button's own shadow root and the native control points at it with a same-root
  `aria-describedby`; `ds-hint` writes the hint text there (any other referenced element gets
  `aria-description`). The hint text is a description, never part of the accessible name.
- **`ds-tooltip` Escape now stops propagation** while open, so a surrounding modal or drawer stays
  open; and a shadow-host trigger counts as `:focus-visible` through its focused inner control.

## Consequences

- Colored snackbars and hints change visually; all visual baselines are re-shot.
- Persistent toasts can stack past what 2.4.11 allows at 320 px — out of scope, tracked in the
  a11y plan.
- Reference mode does not watch the trigger's state: the consumer removes `reference` together
  with the reason for the hint.
- `disabledInteractive` host styling lives on an `is-disabled-interactive` class, because the
  disabled look otherwise keys on the native `[disabled]` attribute.
