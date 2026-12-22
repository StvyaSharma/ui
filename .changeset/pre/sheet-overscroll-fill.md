---
"@ui-sdk/core": patch
---

In `web.css`, a Popover, Menu, Select, Combobox, Autocomplete, Date Picker or Dialog shown as a sheet keeps its background past its bottom edge, so dragging it up past its largest snap point no longer shows the page under it. The sheet's bottom border is gone too, like the Drawer's.
