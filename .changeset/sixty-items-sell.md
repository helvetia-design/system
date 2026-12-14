---
'@helvetia-design/core': minor
---

**core**: New `@helvetia-design/core/ssr` export with `ssrRenderOptions` and `ssrSerializeShadowRoot` for server rendering in CMS and plain HTML pages.
**core**: Server-rendered components look the same before and after the page loads, and no longer pick up styles from page element ids.
**carousel**: The page no longer jumps to a carousel below the fold when it loads or its value changes.
**accordion**: Nested accordions no longer show each other's open state.
**react**: Server-rendered pages with more than 300 components in one wrapper, such as `DsRoot`, are fully styled.
**playwright**: New `ssrMode()` helper runs SSR tests scoped or mixed, and `waitForServerMarkup()` no longer hangs in Firefox and WebKit.
