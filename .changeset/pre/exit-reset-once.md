---
"@ui-sdk/core": patch
---

A Collapsible panel kept mounted with its own `inert={!open}` no longer stays inert after it reopens. Stopping an exit that already finished, as a reopen does, now leaves `inert` as its owner wrote it.
