---
"@ui-sdk/core": patch
---

Return focus to the right place when a dialog opened from another dialog's `onOpenChangeComplete` closes. The first dialog now lets go of the page before it records where focus goes back, so the second one can follow it.
