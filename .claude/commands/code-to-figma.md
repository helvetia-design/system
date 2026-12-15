---
description: Code → Figma: generate a shipped ds-* component in the Figma library from its code
argument-hint: <ds-component>
---

Code → Figma for `$ARGUMENTS`. Figma mirrors code; the component's source in this repo is the
truth and the generated Figma component must match it (variants, token bindings, anatomy).

If `$ARGUMENTS` is empty, ask which `ds-*` component to push and stop.

Otherwise invoke the `ds-figma` skill with `$ARGUMENTS` and run its playbook in this session.
Do not restate its steps here: the skill owns the plan, token sync, the default-variant gate,
the isolated Figma build, and the docs. Its gates stop for the human; wait at each one.

If the Figma MCP is not authorized, stop and say so. Never skip Figma silently.
