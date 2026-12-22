---
"@ui-sdk/core": patch
---

Async options load the full list when a choice or a close puts a label in a Combobox's field, instead of searching for that label. Pass the change's details to `setQuery()`, as `onQueryChange={movies.setQuery}` does.
