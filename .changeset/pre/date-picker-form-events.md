---
"@ui-sdk/core": patch
---

Picking a day, a preset or Clear in a Date Picker fires native `input` and `change` events on its form, like a Select does. A typed date already fired them from its input.
