# 46. Select and datepicker open in a drawer on touch

Package: `packages/core`

Kind: design

Date: 2026-12-11 · Deck: https://claude.ai/artifact/MqjZC1EsH2R7akDGBdiiV7

## Status

Accepted

## Context

ds-select and ds-datepicker open inline popups on every viewport. On phones the select list (304 px wide, 300 px max) covers the fields below, the calendar is a fixed 264 px box with 32 px days and a 24 px trigger, and the popup radius (6 px) differs from the 12 px of drawer and containers. The hint already opens ds-drawer on touch screens (width < 1024 px). Research: `docs/plans/components/select-datepicker-mobile-research.md`.

## Decision

Below the touch breakpoint the hint uses, ds-select and ds-datepicker open their list and calendar in ds-drawer: rows 48 px, calendar days at least 40 × 44 px filling the width, close via ×, Escape and backdrop, dialog named like the field. The date field stays typeable. Desktop is unchanged. No API change.

## Considered options

- Fix the popup (bigger targets, full field width): cheapest, but the list still covers the form and the hint stays the odd one out.
- Native select and date input on touch: best platform support, but no multiple/search/clear, two code paths, OS look breaks the brand.

## Consequences

Two behaviour changes on touch widths: the look (new mobile baselines for open states) and the DOM/ARIA (the popup becomes a dialog; tests that query it break). Props, events and slots are unchanged. Three Component tokens are new (`Select.Option.Height.Touch`, `Datepicker.Calendar.Day.Height.Touch`, `Datepicker.Calendar.Nav.Height.Touch`, each the 48 px control alias) and two CSS variables are public with them. Details beyond ADR 0041:

- A searchable select does not focus its search field on open, so the on-screen keyboard stays down; a tap on the field raises it. The list takes focus and its highlighted row shows the position.
- The list scrolls inside the drawer, capped at 50% of the viewport height; the title stays put.
- Crossing the breakpoint while open closes the list and returns focus to the trigger.
- Open question: width vs pointer type (a narrow desktop window also gets the drawer).
