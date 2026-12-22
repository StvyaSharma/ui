---
"@ui-sdk/core": patch
---

`onHighlight`'s `details.index` counts only the items, so a select-all or create option before them no longer sends a virtualizer one row too far.
