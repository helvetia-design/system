# ds-design-research — lessons

One line per lesson, newest first: `- <date> · <slug> · <what to do next time> (why)`.
Max 20 lines. When full, or when a lesson repeats, move it into `SKILL.md` as a rule and delete
it here.

- 2026-12-11 · select-datepicker-mobile · public baloise.be/helvetia.de pages have no select or datepicker: say so on the "real pages" slide and use the DNA form card (D11) as the backdrop (profile.mjs finds no form elements on claim landing pages)
- 2026-12-11 · select-datepicker-mobile · phone mock: width 496 with border-box so the inside is 480 (320 × 1.5); a 480 box gave 404 px of field and cut the calendar
- 2026-12-11 · select-datepicker-mobile · measure popups on your own dev server (DS_PORT=<free>, port 4000 may be another worktree); dark slides need an explicit text colour on white mocks
- 2026-12-18 · segment · never read a duration from `tokens.py resolve` without the alias comment: reduced-motion value shows as the token value (base = 200ms, not 100ms); read the `/** */` comment in base.tokens.css (challenge caught a false D16 pain point)
- 2026-12-18 · segment · Material 3 and Apple HIG fetch returns titles only: go straight to the Playwright MCP for them (or the Android Compose page for M3)
- 2026-12-18 · segment · a tonal change (e.g. new track colour) needs its own pain point; the reviewer flags changes that close none
- 2026-12-19 · segment · a round-2 tweak of a decided component: ask once for depth (quick + one compare page vs deck) and reuse the earlier research; `tokens.py resolve` returned nothing for `--ds-segment-*`, grep `packages/tokens/dist/css/base.tokens.css` instead
- 2026-12-19 · segment · scale slide mocks from a Python generator with inline px (scale factor per mock) and keep seg tracks `align-self:flex-start`; at 1.5× text is exactly 24px, at 2–3× the option slides fill 1080px
- 2026-12-19 · segment · before proposing an option that reuses a token colour, check an alias exists for that layer (challenge: no border alias points to primary-3); grade a pain by what was measured: token identity is A, "reads as a button" is D
