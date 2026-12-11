---
'@helvetia-design/core': minor
---

**content/stack**: The `layout` prop of `ds-content` and the `alignment` prop of `ds-content` and `ds-stack` are deprecated and log a console warning. They will be removed in 1.0.0. Use `direction` and `align` instead.
**app-footer**: Links, social links or a logo added to the footer after the page has loaded now show up.
**root/carousel/app-footer**: An unknown language in `allowed-languages`, `fallback-language` or `language` no longer breaks the carousel and footer. It is ignored with a console warning, and the components fall back to English.
**carousel**: Switching `variant` at runtime now keeps the arrows and the selected item in sync.
**card**: An unsupported `color` value no longer adds a style class to the card.
**data-item**: Screen readers now announce the value together with its label.
**heading**: A wrapping heading with `auto-level` no longer loses its font size.
