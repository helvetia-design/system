---
description: Start core components dev server
allowed-tools: Bash(pnpm start:*)
---

Run `pnpm start:test` with run_in_background. It serves on http://localhost:4000 with the SSR test bundle,
so `play:component` can test against it. Report the URL once it's ready. Don't stop it.
