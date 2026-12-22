---
"@ui-sdk/react": patch
---

`mergeProps` keeps a `className` function of the part's state as a function, joining it with the other class names once the state is known, as it already did for `style`. It used to turn the function into text.
