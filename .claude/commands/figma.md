---
description: Component into Figma (Workflow D)
argument-hint: <ds-component>
---

Start DS team Workflow D (component into Figma) for: $ARGUMENTS.

**Kickoff banner first**, as its own text message before any tool call: rendered markdown, heading
`## 🧱 The Fellowship of the Brick taking over`, then **Workflow D — Component into Figma** · `ds-<name>`, then the
step line below as a numbered list (one item per `→`, `∥` items on one line, each
`<emoji> **<Display name>** / <action>`, consecutive steps of one agent nested under it). Display names: 👑 Guild Master, ⚔️ Sir Plans-a-Lot,
🧙 Brick Wizard, 🧪 Potion Taster, 🛡️ Tab Knight, 🧝 J.R.R. Token, 📜 Scroll Keeper, 🧚 Pixel Fairy,
🗺️ Quest Master, ⛔ human. Full format:
`docs/agents/ds-team.md` → Kickoff banner. Don't stop after the banner: in the same turn run
`node scripts/fellowship-board/board.mjs start D ds-<name>`, then start the dev server in the background (`pnpm start:test`, you stop it at the end), then `docs/agents/workflows/d-component-into-figma.md`. You are the orchestrator; dispatch agents. If `docs/plans/components/<name>-brief.md` has a `## Paused` block, this is a resume: follow the workflow file’s “1a · Pause for findings → Resume”.

- **D — Component into Figma:** `⚔️ plan → 🧝 tokens → ⛔ gate → 🧚 map + default → ⛔ default gate → 🧚 fan-out + review + copy me + anatomy + measurements ∥ 📜 guidelines + stories → ⛔ approve Figma`
