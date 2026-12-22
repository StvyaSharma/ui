---
"@ui-sdk/core": patch
---

A `for` you give a part, like `FieldLabel`, now wins over the one it sets, as `id` and `aria-label` do, so a server-rendered label points at a control with its own id.
