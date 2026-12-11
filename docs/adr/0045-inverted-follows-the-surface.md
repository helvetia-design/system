# 45. The surface decides the look

Package: `packages/core`, `packages/styles`

Kind: design

Date: 2026-12-09

## Status

Accepted. Amended 2026-12-10: a third value, colored, replaces the boolean flag. The property is
internal until the follow-up PR adds the remaining light-surface resets.

## Context

Toast, the hint panel and the dark notification are dark surfaces inside the light theme
(ADR 0044). DS components slotted into them kept their light-background look unless the consumer
set `inverted` on every child. ADR 0038 made inverted a state of the surface; the consumer should
not have to repeat it. Brief: `docs/plans/components/surface-inverted-brief.md`.

Colored fills (the grey and brand-colored cards, the outline notifications) keep primary text,
but separators inside them (list items, the default divider, accordion-list rows) stayed grey and
nearly disappeared.

## Decision

- **The surface decides, not the consumer.** A surface sets the inherited custom property
  `--ds-surface: default | inverted | colored`; the nearest one wins.
  - `inverted`: toast host, notification non-outline host and `.ds-notification`, hint
    `.hint-content` (not the hint host, its trigger sits on the page), the `primary` card.
  - `colored`: every card color except `primary` and `dashed`, every `outline-*` notification.
  - `default`: an opaque white fill inside another surface (see below).

  Every component with an inverted look switches to it through
  `@container style(--ds-surface: inverted)`.

- **The colored look only changes separators**: the resting list item separator, the default
  divider and the accordion-list row line turn primary (`*Colored*` component tokens). Explicit
  divider colors, hover and active states and everything else keep the default look. There is no
  `colored` prop.
- **Written once** in `packages/core/src/surface.scss`: the setters `dark`, `colored`, `light`;
  the queries `when-inverted`, `when-colored`; the looks `host-inverted($state)`,
  `inverted($state)`, `host-colored($state)` and `colored-look($state)`. Forced colors resets
  both `dark` and `colored` to `default`. The last two emit the explicit
  `.is-inverted` rule and its twin `:not(.is-inverted)` inside the query: same specificity, same
  position, so the twin beats the color rules by source order.
- **Auto inverted == explicit `inverted`**, for every color and state: disabled and loading stay
  excluded where explicit inverted excludes them. Invalid `ds-text` and `ds-icon` take the new
  `Text.Color.InvertedDanger` / `Icon.Color.InvertedDanger` (danger-3, 5.85:1 on the Helvetia dark
  surface), explicit and auto alike; the default danger red fails contrast on dark. `ds-text` is
  the one hand-written twin (it paints one resolved color class); in CSS mode `.ds-text.is-danger`
  takes the inverted danger color, because the class has no invalid state.
- **An opaque white fill sets `default` for its content**: the white inverted button
  (`color(inverted)`, explicit or auto), `ds-tag`, the default and `dashed` card. Every card also
  resets the inherited card color modifiers, so a white card inside a colored or primary card is
  white.
- **Public CSS variables still win** (`--icon-color`, `--spinner-logo-color`, `--close-color-*`),
  so a surface's own icons and spinners do not flip. The spinner logo reads its color in JS from
  `--_spinner-logo-color`, which carries the twin.
- **Not a token, not registered.** A context switch, not a design value: a token would emit it on
  `:root`, and `@property` adds nothing for an unregistered inherited property.
- The `inverted` prop stays, not deprecated: it still works everywhere, and it is the only switch
  in browsers without style queries. `inverted="false"` cannot force the light look inside a dark
  surface.
- Surfaces keep their hardcoded `inverted` on internal children (close, action button), so
  browsers without style queries look as before.

## Considered options

- **JS ancestor lookup (`closest()`).** Does not cross shadow roots, does not reach hybrid CSS
  classes, does not run in SSR. Rejected.
- **The surface sets every child's `--mod-*` (the `ds-list` pattern, ADR 0042).** Couples the
  surface to every child's tokens. Rejected.
- **A token for the flag (ADR 0043 precedent).** Emitted on `:root`, a brand override would flip
  every page; DTCG has no boolean type. Rejected.
- **Two boolean flags (`--ds-surface-inverted`, `--ds-surface-colored`).** Allow inverted and
  colored at once, and every reset must clear both. Rejected for one property with three values.

## Consequences

- Visible change: a plain `<ds-button>` in a toast becomes the white inverted button; slotted DS
  components inside a white inverted button keep their default look.
- Visible change: separators in colored cards and outline notifications are primary, not grey.
- Browser support: Chrome 111+, Safari 18+, Firefox 151+. Older browsers keep today's look,
  including grey separators on colored surfaces.
  Checked once: Chromium 147 and WebKit 26.4 switch, Firefox 148 keeps today's look; SSR
  (declarative shadow DOM) switches before hydration.
- Light fills not yet reset (popup, drawer and modal opened inside a surface, form fields)
  inherit the surface. That is why the property stays internal: the follow-up PR adds those resets, then
  documents the flag.
- `.ds-link` in a hint now uses the inverted link tokens instead of `--hint-color-link`.
