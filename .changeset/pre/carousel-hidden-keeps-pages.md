---
"@ui-sdk/core": patch
---

A Carousel that stops being rendered, like one in a popup that closes, keeps its pages and its current page until it shows again. Before, it went back to the first page, and a looping one that was still moving could throw when it came to rest.
