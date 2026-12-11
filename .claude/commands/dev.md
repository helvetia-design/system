---
description: Start the core dev server for playbook and test runs
allowed-tools: Bash(pnpm start:*)
---

Run `pnpm start:test` with run_in_background. It serves on http://localhost:4000 with the SSR test
bundle, so `pnpm play:component` can test against it, and opens no browser window. Report the URL
once it's ready. Don't stop it.
