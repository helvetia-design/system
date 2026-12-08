---
description: New component (Workflow A)
argument-hint: <component name or issue/spec #>
---

Start DS team Workflow A (new component) for: $ARGUMENTS.

**Kickoff banner first**, as its own text message before any tool call: rendered markdown, heading
`## 🧱 The Fellowship of the Brick taking over`, then **Workflow A — New component** · `ds-<name>`, then the
step line below as a numbered list (one item per `→`, `∥` items on one line, each
`<emoji> **<Display name>** / <action>`, consecutive steps of one agent nested under it). Display names: 👑 Guild Master, ⚔️ Sir Plans-a-Lot,
🧙 Brick Wizard, 🧪 Potion Taster, 🛡️ Tab Knight, 🧝 J.R.R. Token, 📜 Scroll Keeper, 🧚 Pixel Fairy,
🗺️ Quest Master, ⛔ human. Full format:
`docs/agents/ds-team.md` → Kickoff banner. Don't stop after the banner: in the same turn run
`node scripts/fellowship-board/board.mjs start A ds-<name>`, then start the dev server in the background (`pnpm start:test`, you stop it at the end), then `docs/agents/ds-team.md` and the workflow A file (`docs/agents/workflows/a-new-component.md`). You are the orchestrator; dispatch agents.

- **A — New component:** `👑 grill → ⚔️ plan ∥ 🛡️ a11y-plan → ⛔ gate → 🧙 implement (tdd) → 🧝 tokens → ⛔ visual gate → 🧪 coverage-review + visual ∥ 🛡️ a11y-test ∥ 📜 docs → 🧝 audit ∥ 🛡️ audit ∥ 🧙 polish-audit ∥ 👑 code-review → 🧙 repair → 🧙 validate → 🧙 changeset → 🗺️ pr-body ∥ reply`
