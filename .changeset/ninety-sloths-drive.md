---
'@helvetia-design/core': patch
---

**core**: Server-rendered pages with declarative shadow DOM are about 12% smaller (one `<style>` per component instead of two), and the reset still applies before hydration under a nonce-based `style-src`. Add `<meta name="csp-nonce">` to the rendered `<head>`.
