---
"@ui-sdk/core": patch
---

A closed Tooltip whose content holds an element, like a `<kbd>`, no longer reads computed styles as it mounts. Only content with a hidden part, like a shortcut's keys, reads its text to name the trigger.
