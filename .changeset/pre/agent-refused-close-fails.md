---
"@ui-sdk/core": patch
---

An agent's `close` or `closeAll` that leaves an Accordion section open, like the one section that must stay open, now fails the step instead of passing. So do `openAll` on an Accordion and `selectAll` on a Listbox that open or select one at a time. A close of a section that is already closed still passes.
