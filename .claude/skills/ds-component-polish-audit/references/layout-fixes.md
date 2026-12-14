# Layout breaks and their fix

What a `stress` screenshot shows, the usual cause, and the fix to suggest in a finding.

Adapted from the `break-ui` skill (MIT, © 2026 Emil Kowalski,
https://github.com/emilkowalski/skills/blob/main/skills/break-ui/SKILL.md).

| What you see                                             | Cause                                         | Fix                                                                   |
| -------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------- |
| Icon or avatar squished into an oval                     | Flex child shrinking                          | `flex-shrink: 0` on the icon and any fixed-size box                   |
| Text overflows its box instead of wrapping               | Flex/grid child has `min-width: auto`         | `min-width: 0` on the text column (`minmax(0, 1fr)` in grid)          |
| Email or URL runs past the edge                          | No break opportunity in the string            | `overflow-wrap: anywhere` on that element                             |
| Trailing action pushed off-screen or clipped             | Middle content took all the space             | `min-width: 0` on the middle, `flex-shrink: 0` on the action          |
| Badge or tag wraps onto two lines                        | It is allowed to shrink                       | `white-space: nowrap; flex-shrink: 0`, and decide what yields instead |
| Icon centered against a three-line label looks adrift    | `align-items: center` on rows of mixed height | Top-align once the text can wrap                                      |
| Last row cut off mid-glyph                               | Fixed height, no fade or scroll affordance    | Visible scrollbar or fade mask; make sure `overflow` is intended      |
| Long word breaks mid-word in a heading                   | `word-break: break-all`                       | `overflow-wrap: anywhere` (breaks only when it has to)                |
| Orphaned dash or empty line for a missing optional value | Placeholder rendered for an empty slot        | Omit the line, or reserve its height on purpose                       |
| Numbers jitter when they update, columns misalign        | Proportional figures                          | `font-variant-numeric: tabular-nums`                                  |
| `1284`, `NaN`, `undefined` rendered raw                  | Unformatted number                            | `Intl.NumberFormat`; guard null                                       |
| Long translated button label overflows                   | Fixed `width`                                 | Width from content with `min-width`                                   |
| Diacritics or tall scripts clipped                       | Tight `line-height` with `overflow: hidden`   | Looser `line-height`, or no clipping on text boxes                    |
| Truncated text with no way to read it                    | `text-overflow: ellipsis` and nothing else    | `title` or tooltip, and the full value somewhere else                 |
| Raw `<b>` or `&amp;` in the output                       | Wrong escaping layer                          | Escape once, at render; never `innerHTML` with user data              |

## Truncate, wrap or clamp

Decide per text slot, not once for the component:

- **Wrap** what the user needs in full to identify something: labels, headings, option text.
- **Truncate at the end** secondary text whose start carries the meaning. Always pair it with
  a way to read the full value.
- **Truncate in the middle** when values differ at the end: file names, emails on one domain.
- **Clamp** (`line-clamp`) multi-line previews in cards, so card heights stay predictable.
- **Never truncate** numbers, amounts, dates or anything the user compares.
