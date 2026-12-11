---
'@helvetia-design/core': patch
---

**tabs**: Navigation tabs now update the selected tab when a router moves aria-current to another link or replaces the link element (#380)

**steps**: Navigation steps now update the active step and filled connectors when a router moves aria-current to another link. Hiding or showing a step at runtime renumbers the steps and updates the connectors. If the selected step in the panels variant becomes hidden, the selection moves to the first visible, enabled step without emitting dsChange (#380)
