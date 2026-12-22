---
"@ui-sdk/core": patch
---

A modal's scroll lock keeps the page where it was on a page whose `<body>` sets the viewport's overflow, like `html, body { height: 100% } body { overflow-x: hidden }`. It used to jump to the top when the modal opened and stay there after it closed.
