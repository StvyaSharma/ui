---
"@ui-sdk/core": patch
---

Hidden form inputs and visually hidden text stay inside their containing block instead of sitting 1px past its start corner, so a layout check that measures boxes no longer reports them outside their card.
