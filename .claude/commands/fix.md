---
description: Bug fix (Workflow B)
argument-hint: <issue #, findings file, or description>
---

Start DS team Workflow B (bug fix) for: $ARGUMENTS.

**Kickoff banner first**, as its own text message before any tool call: rendered markdown, heading
`## 🧱 The Fellowship of the Brick taking over`, then **Workflow B — Bug fix** · `ds-<name>`, then the
step line below as a numbered list (one item per `→`, `∥` items on one line, each
`<emoji> **<Display name>** / <action>`, consecutive steps of one agent nested under it). Display names: 👑 Guild Master, ⚔️ Sir Plans-a-Lot,
🧙 Brick Wizard, 🧪 Potion Taster, 🛡️ Tab Knight, 🧝 J.R.R. Token, 📜 Scroll Keeper, 🧚 Pixel Fairy,
🗺️ Quest Master, ⛔ human. Full format:
`docs/agents/ds-team.md` → Kickoff banner. Don't stop after the banner: in the same turn run
`node scripts/fellowship-board/board.mjs start B ds-<name>`, then start the dev server in the background (`pnpm start:test`, you stop it at the end), then the workflow B file (`docs/agents/workflows/b-bug-fix.md`). One agent (component-engineer), not the full pipeline. A findings file (`docs/plans/components/<name>-findings.md`) is one batch: fix every finding in it in one component-engineer pass, then mark each resolved in that file.

- **B — Bug fix:** `🧙 reproduce (red) → 🧙 fix (green) → 🧪 review ∥ 🛡️ review ∥ 📜 review → 🧙 fix findings → 🧙 validate → 🧙 changeset (patch) → 🧚 drift check → 👑 pr-body ∥ reply`
