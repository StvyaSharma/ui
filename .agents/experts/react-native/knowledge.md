# React Native knowledge

Measured on React Native 0.88.2 (Expo SDK 58), on an iPhone 18 Pro simulator with iOS 27.2 and an Android emulator.

## How the adapter is built

- It runs core's own primitives. `#host/env` and `#host/intl` in `packages/core/package.json` resolve to `src/host/native` through the `react-native` condition, which Metro sets. Never import a DOM module from the native half.
- A slot's `bind` never runs, and `live` attributes are never written. A part works from `attrs`, `press`, `state` and `present`. What `bind` does on the web, a native part does itself.
- `element()` in core returns nothing on native, so a controller's `focus()` does nothing. Refs do that job.
- `packages/react-native/src/use-primitive.tsx` and a few other files are copies. Edit them in `packages/react/src` and run `node scripts/sync-react-native.mjs`. `pnpm lint` fails on a stale copy.
- `element-props.ts` turns attributes into accessibility props. `hosts.tsx` is the six elements a part can render. `names.ts` resolves `aria-labelledby` to text, since iOS has no such prop.
- `press-event.ts` and `text-control.ts` make the events core expects: `pressEvent()`, `keyEvent(key)`, `inputEvent()`.
- A list item written by hand passes an `id` to its slot. `usePart` called by hand has to pass the props a slot reads from its parent; only `createParts` maps them.

## Popups

- A popup is a `Modal`, which keeps React context, handles back and contains the screen reader, or a layer in `OverlayRoot` (`layers.tsx`). Every `Modal` is a host for layers too, so a popover in a dialog opens over that dialog.
- React Native has no portal, so a layer is an element handed to its host. Native-only files make contexts with `createContext` from `contexts.tsx`, which carries them there. The sync script does it for copied files.
- Closing a submenu and its menu in the same commit froze iOS. `useStaysFor` keeps the parent's `Modal` up until the child's `onDismiss`, with a 500 ms fallback.
- Android ignores `autoFocus` inside a `Modal`. The popup focuses its field in `onShow` (`focusFirst`).
- A press inside one modal never reaches the views under it, so outside presses are caught by a full-screen view in the modal.

## Touch

- Drags use raw responder props (`useDrag`), not `PanResponder`, so a `ScrollView` can be told to wait. `onResponderGrant` returns `true`, which stops Android's `ScrollView` taking the finger.
- On iOS a responder can't stop a `ScrollView` around it: Fabric's checks only its ancestors for one. A vertical drag moves the page too, except in `GestureRoot`.
- Drags that start near a screen edge on Android are the system's back gesture.

- `GestureRoot` provides `GesturesContext`. `gesture-touches.tsx` draws a `Motion` (`motions.ts`) on the UI thread and sends points to JavaScript as it has time, through the same follower the responder path uses. `gesture-drawer.tsx` and `gesture-toast.tsx` are the two with a release of their own.
- Functions a motion calls in core start with `"worklet"`. A worklet has to be declared above the ones that use it, and can't take a class instance, like a `DOMRect`.
- The worklets Babel plugin refuses a spread in the object passed to `usePanGesture`, and Gesture Handler warns about an `undefined` offset.
- On Android a gesture hears fingers on a view with `pointerEvents: "none"`. Disable it instead.
- Measured with a 1.5 s slider drag while JavaScript was blocked 200 ms of every 250: with `GestureRoot` 54 positions drawn on iOS and 42 to 44 on Android, without it 14 to 18, with jumps over 70 points. Idle, both are the same.

## Layout and views

- A `flexBasis` that changes after mount isn't applied. Resizable uses `flexGrow` with `flexBasis: 0`, and `minWidth` or `minHeight` for lengths.
- `Image`'s `onLoad` reports the decoded size on iOS, not the file's. Use `Image.getSize`.
- `TextInput` on Android throws for any child, even an empty one.
- iOS calls `Text` with `onPress` a link. A label sets `accessibilityRole="text"`.
- iOS works out its own percentage from an adjustable's min and max, which reads wrong for some ranges. Set `aria-valuetext`.

## Hermes and Intl

- Neither system has `Intl.Locale`, `Segmenter`, `DisplayNames`, `ListFormat`, `PluralRules` or `RelativeTimeFormat`, nor `formatRange`.
- iOS also lacks `NumberFormat.formatToParts` and compact notation, leaves `calendar` and `numberingSystem` out of `resolvedOptions`, and ignores them as options. They work as a locale extension: `-u-ca-gregory-nu-latn`.
- `packages/core/src/host/native/intl.ts` covers what the components need. Date segments fall back to English names.

## Testing

- `pnpm --filter @ui-sdk/react-native test` runs Jest with React Native Testing Library. It has no layout, so it proves state and accessibility props only. What a finger drags runs twice, the second time inside `GestureRoot` with the fakes in `test/fakes`.
- `packages/react-native/example` puts every component on a screen, logs each callback, and has a `testID` on what tests press.
- The simulator's accessibility tree shows names, roles and values. The iOS Simulator can't run VoiceOver, so what's spoken needs a person with a phone.
