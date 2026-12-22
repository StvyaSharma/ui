---
"@ui-sdk/core": patch
---

A controlled popup with no exit animation now keeps its content until focus has gone back to the trigger, so the content's `focusout` says where focus went instead of `null`.
