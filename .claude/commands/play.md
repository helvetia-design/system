---
description: Run one component's Playwright tests in core
argument-hint: <component> ["<test name>"] [--suite component|a11y|ssr]
allowed-tools: Bash(pnpm play:*)
---

Run `pnpm play:component $ARGUMENTS`. It needs the dev server from `/dev` (`pnpm start:test`) and
exits with code 3 when none runs. Report pass/fail and failing test names with the error.
