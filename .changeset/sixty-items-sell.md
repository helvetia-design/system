---
'@helvetia-design/core': minor
---

**carousel**: The page no longer jumps down to a carousel below the fold when it loads or its value changes; only the carousel itself scrolls.
**playwright**: SSR tests can now also run in scoped or mixed mode through the new `ssrMode()` helper, the hydration error for leftover `c-id` attributes now explains how to fix it, scoped SSR tests now pass against the local dev server, and `waitForServerMarkup()` no longer hangs in Firefox and WebKit.
**tabs/steps/segment/data**: Server-rendered markup that is not yet loaded now shows the correct layout (tab and step lists, segment items, horizontal data).
**accordion**: Nested accordions no longer show each other's open state, and the heading has no extra margin before it loads.
**slider/datepicker/brand-icon/shape**: Server-rendered markup that is not yet loaded now shows the track and thumb, calendar, brand icons with their server-fetched SVG, and the shape colour.
**core**: New `@helvetia-design/core/ssr` export for CMS and plain-HTML server rendering: `ssrRenderOptions` (ready `renderToString` options; no 300-component limit) and `ssrSerializeShadowRoot`. Most components render scoped, while complex ones (navbar, carousel, tabs, overlays, selects, …) stay declarative shadow DOM.
**icon/brand-icon**: Keep their size while the icon is loading, so the page no longer shifts when it appears.
**notification**: A brand icon in a server-rendered notification now sits in the same place before and after the page loads.
**react**: Server-rendered pages with more than 300 components inside one wrapper, such as `DsRoot`, are now fully styled instead of leaving the rest as bare tags.
**brand-button**: Server-rendered and scoped brand buttons now get the same base reset as the other components, so their box sizing and margins match.
**icon/hint**: Every icon in a server-rendered scoped page, in hints and everywhere else, now sits in the same place before and after the page loads.
**button/card/text/heading/checkbox/radio**: A page element with the id `button`, `card`, `text`, `heading` or `hint` on a server-rendered component no longer picks up the component's own styles.
**app-navbar/segment**: In scoped server rendering, a page element with the id `nav` or `pill` on these components no longer picks up their styles.
**card**: Server-rendered scoped cards no longer show extra space below headings and paragraphs inside the card content.
