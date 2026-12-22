---
"@ui-sdk/core": minor
"@ui-sdk/react": patch
"@ui-sdk/react-native": minor
---

Add `@ui-sdk/react-native`, experimental: the components for iOS and Android, on the same core, with the same part names, options and controllers as `@ui-sdk/react`. Parts take a `style` function of their state, and popups open in a `Modal`. `OverlayRoot` lets popovers, tooltips and search lists leave the page usable and shows toasts over dialogs, and `GestureRoot` draws drags on the UI thread with Gesture Handler and Reanimated, which are optional.
