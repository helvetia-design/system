# Stress catalog

Worst-case content for the `stress` section of `test/<name>.visual.html`. Take every row whose
kind of value the component renders — a label, a number, a list, an image — and spread the
values over the section's instances, as real data does. Each value is something a real user or
a CMS editor can produce; random filler (`aaaa…`) proves nothing.

Adapted from the `break-ui` catalog (MIT, © 2026 Emil Kowalski,
https://github.com/emilkowalski/skills/blob/main/skills/break-ui/CATALOG.md).

## Text (labels, headings, slot content)

| Value                                                | Breaks                                                             |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| `Kfz-Haftpflichtversicherungsbeitragsrückerstattung` | Unbroken compound: overflows unless the text may wrap anywhere     |
| `Paramètres de confidentialité et de sécurité`       | Translation runs ~30% longer than the German or English label      |
| A label that needs three lines                       | Icon and trailing action alignment once the text wraps             |
| `J`                                                  | One character: collapsed width, tiny hit area when the label links |
| Empty string, `   `, optional slot left out          | Stray gap, empty pill, orphaned divider or dash                    |
| `Đặng Thị Ngọc Hân`                                  | Stacked diacritics clipped by tight `line-height` + `overflow`     |
| `王秀英`                                             | CJK has no spaces and breaks anywhere                              |
| `نور الهدى عبد الرحمن`                               | RTL: icons and punctuation land on the wrong side                  |
| `👩🏽‍💻 Priya`                                           | Emoji sequence: `.charAt(0)` / slicing cuts it apart               |
| `<b>bold</b>` / `&amp;`                              | Must render as literal text                                        |
| A 2,000-character paragraph                          | Clamp, "show more", container growth                               |

## Unbreakable strings (email, URL, file name, id)

| Value                                                              | Breaks                                                   |
| ------------------------------------------------------------------ | -------------------------------------------------------- |
| `bartholomew.fitzgerald@northwind-industries-holdings.example.com` | Pushes every sibling off the row                         |
| `https://example.com/schaden/melden/9f8e7d6c5b4a?tab=dokumente`    | End-truncation hides the part that differs               |
| `Police_2026_final (revidiert) v12 [freigegeben].pdf`              | End-truncation hides version and extension (file-upload) |

## Numbers (counter, badge, pagination, progress, table cells)

| Value                     | Breaks                            |
| ------------------------- | --------------------------------- |
| `0`                       | Zero state, empty bar             |
| `1`                       | Plural ("1 Einträge")             |
| `1284`, `1000000`         | Thousands separator, badge width  |
| `12345678.90` as currency | Overflows a totals column         |
| `-42.5`, `142%`           | Sign, meters past their bounds    |
| `99` next to `100`        | Width jump without `tabular-nums` |

## Collections (options, tabs, steps, list, table, carousel)

| Value                                | Breaks                                           |
| ------------------------------------ | ------------------------------------------------ |
| 0 items                              | Whether an empty state exists at all             |
| 1 item                               | Grids and carousels that assume several          |
| Many items (enough to overflow)      | Scroll affordance, wrap into a wall, overflow UI |
| One item much larger than the others | Rows stretching to the tallest item              |

## Media (picture, logo, icon, card media)

| Value                            | Breaks                                                 |
| -------------------------------- | ------------------------------------------------------ |
| No image / a URL that 404s       | Broken-image icon, collapsed box                       |
| 4000×200 and 200×4000 images     | Distortion without `object-fit`, blown-out card height |
| Image without `width` / `height` | Layout shift while it loads (CLS)                      |

## Environment

The `📱 Mobile Chrome` project already renders the section at phone width. These are not CI
screenshots; name them as "not run" in the report unless you checked them by hand:

| Condition         | Breaks                                       |
| ----------------- | -------------------------------------------- |
| Browser zoom 200% | Fixed heights clip growing text              |
| `dir="rtl"`       | Chevrons, padding, order of trailing actions |
| Narrow container  | A full-width design reused in a 280px column |
