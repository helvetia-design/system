---
description: Feature (Workflow C)
argument-hint: <ds-component + feature, or issue/spec #>
---

Start DS team Workflow C (feature) for: $ARGUMENTS.

**Kickoff banner first**, as its own text message before any tool call: rendered markdown, heading
`## 🧱 The Fellowship of the Brick taking over`, then **Workflow C — Feature** · `ds-<name>`, then the
step line below as a numbered list (one item per `→`, `∥` items on one line, each
`<emoji> **<Display name>** / <action>`, consecutive steps of one agent nested under it). Display names: 👑 Guild Master, ⚔️ Sir Plans-a-Lot,
🧙 Brick Wizard, 🧪 Potion Taster, 🛡️ Tab Knight, 🧝 J.R.R. Token, 📜 Scroll Keeper, 🧚 Pixel Fairy,
🗺️ Quest Master, ⛔ human. Full format:
`docs/agents/ds-team.md` → Kickoff banner. Don't stop after the banner: in the same turn run
`node scripts/fellowship-board/board.mjs start C ds-<name>`, then start the dev server in the background (`pnpm start:test`, you stop it at the end), then `docs/agents/ds-team.md` and `docs/agents/workflows/c-feature.md`. You are the orchestrator; dispatch agents.

- **C — Feature:** `👑 grill → ⚔️ plan → ⛔ gate → 🧙 modify (tdd) → 🧝 tokens → 🧪 coverage-review + visual ∥ 🛡️ a11y-test ∥ 📜 docs → 🧝 audit ∥ 🛡️ audit ∥ 🧙 polish-audit ∥ 👑 code-review → 🧙 changeset (minor) → 🧚 drift check → 🗺️ pr-body ∥ reply`
