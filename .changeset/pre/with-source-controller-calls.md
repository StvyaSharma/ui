---
"@ui-sdk/core": patch
---

A controller call inside `withSource` reports the source it's given, like a keyboard press an action awaited, instead of `"programmatic"`. A controller call made from a change callback still reports `"programmatic"`.
