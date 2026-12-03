---
"@ui-sdk/vue": patch
---

`providePartAttributes`, from `@ui-sdk/vue/primitive`, gives every part of a primitive its attributes from the component around it, like the classes of a theme, without a component around each part. It takes the primitive and a function of a part's slot and the attributes it was given. It's experimental.
