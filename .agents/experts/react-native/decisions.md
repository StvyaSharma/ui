# React Native decisions

Last reviewed: 2026-12-22, the whole package at `439f304e`.

- **A package of its own, beside `@ui-sdk/react`.** Same part names, options, reasons and controllers. `style` as a function of state replaces `className`, `data-*` and CSS variables.
- **Core's primitives, not a second engine.** A behavior fixed in core is fixed here.
- **The platform is picked at build time**, through the `react-native` condition. Web bundles carry no native code and there's no runtime switch.
- **`Modal` for every popup, no overlay host.** An overlay needs setup at the app's root and loses the app's React context.
- **No dependency on Gesture Handler or Reanimated.** Drags run on the JavaScript thread. That's the cost of no dependencies.
- **Options with no meaning on a phone are left out of the types**: `form`, `container`, `presentation`, `keepMounted` on popups, `inline`, hover and shortcuts. Accepting and ignoring them would hide mistakes. Controls copied whole from React keep `form` and `previewOnHover`, which the docs say do nothing.
- **Web only for now**: Scroll Area, Menubar, Navigation Menu, Hover Card, Token Input, Trigger Menu and File Input.
- **No hardware keyboard navigation yet.** React Native doesn't send key events by default.
- **Carousel's `loop` rewinds.** Continuing in the same direction needs cloned slides.
- **Image Cropper reports the crop and doesn't cut.** Cutting needs native code.
- **Resizable's `autoSaveId` needs a `storage`.** There's no `localStorage`, and picking a library for the app would be a dependency.
- **A label's words are read from its children.** A label that shows them through a component needs an `aria-label`, and a warning says so in development. Android can also follow the id.
- **Everything is `@experimental`** until it's been used on real devices with a screen reader.
