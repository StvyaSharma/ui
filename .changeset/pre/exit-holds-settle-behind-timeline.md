---
"@ui-sdk/core": patch
---

In WebKit browsers like Safari, a Drawer or a Popover shown as a sheet closed from script, like by setting `open` to false, plays its exit animation again instead of sometimes hiding at once.
