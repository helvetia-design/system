# Plan: token segment order for Select container and FileUpload

Rule: `packages/tokens/CONTEXT.md` → "Token Naming Anatomy"
(`component-variant-element-category-property-state`) and "Variant Naming".

## Result

The first idea was `Base` → `Default`. The naming check showed the real problem: the state sat before
the property (`Color.Base.Border`). In the right order (`Color.Border.Base`) `Base` is the resting
state of a Base/Hover/Active/Focus/Disabled group, which the rule allows. No `Default` token needed.
Variants (Success, Warning, Danger) move before `Color`.

| Old | New |
| --- | --- |
| `Select.Container.Color.<State>.<Property>` | `Select.Container.Color.<Property>.<State>` |
| `Select.Container.Color.<Variant>.<Property>` | `Select.Container.<Variant>.Color.<Property>` |
| `FileUpload.DropZone.{Border,Text,Background}.Color.<State>` | `FileUpload.DropZone.Color.{Border,Text,Background}.<State>` |
| `FileUpload.DropZone.Border.Color.<Variant>` | `FileUpload.DropZone.<Variant>.Color.Border` |
| `FileUpload.{Label,FileName,FileSize}.Text.Color`, `FileList.{Background,Text}.Color…` | `….Color.{Text,Background}…` |

36 tokens moved (Select 16, FileUpload 20). Each old token stays as a deprecated alias that
resolves to the new one (pattern as Toast); removal in the next major.

## Done

- `Base.tokens.json`: new tokens, old ones deprecated, `variableId` kept on the old ones.
- `file-upload.host.scss`: 25 references repointed. Select container tokens have no SCSS usage.
- Generated CSS: all 36 old and new names in `base` and `orange-vacations` (tokens + override).
- `naming-rules.js`: no violation left in Select/FileUpload outside deprecated aliases,
  except `Select.Option.Color.{Text,Background}.Highlight`.
- Changeset: minor.

## Left out

- `Select.Option.Color.{Text,Background}.Highlight`: `Highlight` is not in the closed state set.
  Needs a decision (map to `Hover`, or extend the set).
- Same `segment-order` finding in Button (168), Tabs (23), Toggle (20), Card (37), BrandIcon (24),
  AppNavbar (17), Accordion (12), Segment (8), List, Pagination, AppFooter, Picture.
- `Toggle.Padding`, `Steps.Connector.Color`, `Steps.Step.Gap`: `Base` as modifier pair, not a violation.
