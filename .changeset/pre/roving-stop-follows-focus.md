---
"@ui-sdk/core": patch
---

A radio clicked in a read-only Radio group takes the group's tab stop while it has focus, so Tab and Shift+Tab leave the group instead of stopping on the checked radio first. The same holds for a Radio or Tabs change the app cancels. Once focus leaves, the stop goes back to the checked radio.
