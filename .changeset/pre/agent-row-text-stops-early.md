---
"@ui-sdk/core": patch
---

An agent snapshot of a row that holds many components, like a kanban column in one list item, now reads each component's row text only until it has the 200 characters it keeps, instead of walking the whole row for every component.
