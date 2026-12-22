---
"@ui-sdk/core": patch
---

`web.css` no longer puts a 300ms transition delay on buttons, menu items and options, so a hover transition from your own classes, like Tailwind's `transition-colors`, starts at once. A pending part still dims after 150ms.
