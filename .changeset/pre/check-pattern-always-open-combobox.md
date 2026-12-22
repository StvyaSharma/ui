---
"@ui-sdk/core": patch
---

`checkPattern(root, "combobox")` now passes on a list that's always open, like Command's. A list that shows before the check in the same layer as its input skips the open and close keys; one in its own popover or dialog is still checked as a popup.
