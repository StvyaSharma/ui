---
"@ui-sdk/vue": patch
"@ui-sdk/svelte": patch
"@ui-sdk/solid": patch
"@ui-sdk/angular": patch
---

On a page that never provides part attributes, a part no longer looks for a function as it mounts, and a Vue page ships a little less of it.
