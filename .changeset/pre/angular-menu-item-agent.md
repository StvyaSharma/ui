---
"@ui-sdk/angular": patch
---

A menu item is keyed by a generated id, like in React and Vue, so an agent lists the first item without a `value` too. An item's element id now uses that key instead of its `value`.
