---
"@ui-sdk/core": patch
---

A Scroll Area with `stickToEnd` keeps following when a wheel at the end settles a whole pixel short of it, which happens when the browser rounds a fractional end. New content then stays in view.
