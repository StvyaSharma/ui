---
"@ui-sdk/core": patch
---

The check of an item that's selected from the start shows without its enter animation in Select, Combobox and Listbox, so a page mounting one doesn't read every animation on it. A check still animates in once the value changes.
