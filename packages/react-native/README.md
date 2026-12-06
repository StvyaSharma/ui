# React Native

This fork adds experimental native support to UI SDK. It is not a complete port
of the web SDK. The native package uses React Native views and platform controls;
it does not load a WebView, translate DOM events, or import the web adapters.
React 19.2 and React Native 0.83 or later are required. Newer versions have not
been verified. Nothing has been published to npm from this fork.

## Use in this workspace

Add `@ui-sdk/core` and `@ui-sdk/react-native` as `workspace:*` dependencies of a
React Native app. Import from the package root or a component subpath:

```tsx
import { Text } from "react-native"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react-native/checkbox"

export function AcceptTerms() {
  return (
    <Checkbox accessibilityLabel="Accept terms">
      <Text>Accept terms</Text>
      <CheckboxIndicator>
        <Text>✓</Text>
      </CheckboxIndicator>
    </Checkbox>
  )
}
```

The app owns layout, colors, typography, and touch-target sizing. Pass native
`style`, `testID`, `accessibilityLabel`, and `accessibilityHint` props. Text must
be inside `Text`. Keep labels descriptive and localized. Allow text scaling,
and use a minimum interactive area of 48 by 48 logical pixels in app styles.

## Implemented parts

| Entry         | Parts                                                                                         | Native behavior                                                                |
| ------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `button`      | `Button`                                                                                      | Button role, disabled and pending states                                       |
| `checkbox`    | `Checkbox`, `CheckboxIndicator`                                                               | Checked and mixed states; decorative indicator excluded from traversal         |
| `switch`      | `Switch`                                                                                      | Platform switch, checked state, controlled or uncontrolled value               |
| `toggle`      | `Toggle`                                                                                      | Button role with selected state                                                |
| `collapsible` | `Collapsible`, `CollapsibleTrigger`, `CollapsiblePanel`                                       | Expanded state; inactive mounted content excluded from traversal               |
| `tabs`        | `Tabs`, `TabsList`, `TabsTab`, `TabsPanel`                                                    | Explicit initial value, tab selection, inactive-panel isolation                |
| `radio`       | `RadioGroup`, `Radio`                                                                         | Mutually exclusive checked state                                               |
| `dialog`      | `Dialog`, `DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose` | Native Modal, Android Back, iOS accessibility Escape, initial and return focus |
| `slider`      | `Slider`                                                                                      | Touch responder, RTL coordinates, bounded and stepped screen reader adjustment |
| `progress`    | `Progress`                                                                                    | Numeric values and indeterminate busy state                                    |
| `input`       | `Input`, `Textarea`                                                                           | Native editing, read-only and disabled state, cancellable edits                |
| `preferences` | `useAccessibilityPreferences`, `announceNative`                                               | Screen reader and reduced motion subscriptions; platform announcements         |
| `primitive`   | `useInteraction`, `focusNative`                                                               | Subscription to core state and native accessibility focus                      |

These APIs are experimental. They do not promise prop-for-prop equivalence with
the DOM adapters. DOM `render`, controllers, form submission, CSS attributes,
keyboard shortcuts, and the web agent bridge are not available in the native
package. Components accept their native host's ordinary props. The adapter does
not currently provide a native `createParts` equivalent.

## State and changes

Pass a value (`checked`, `open`, `pressed`, or `value`) for controlled state, or
its `default` counterpart for uncontrolled state. Defaults are read once. The
callback requests a value; a controlled component changes only after its owner
passes it back. Call `details.cancel()` to reject an uncontrolled change. Both
`disabled` and `readOnly` block changes. User press handlers run first and can
call `event.preventDefault()` to prevent the built-in action.

`@ui-sdk/core/native` is a separate, DOM-free public entry. `createInteraction`
owns controlled and uncontrolled values, cancellation, subscription cleanup, and
reentrant changes, using the existing kernel store. `createNativeRange` adds
finite bounds and decimal-safe stepping. `normalizeRange` clamps and snaps
numbers. These functions have no React Native imports and can run in Node.

`InteractionDetails` carries the reason, source, original host event, and a
cancel method. Native synthetic events are retained as native events, not cast
to DOM `Event`. Screen reader slider actions report `source: "accessibility"`.
Ordinary press events do not reliably identify whether a screen reader caused
them and report `source: "user"`.

## Dialogs and accessibility

`DialogContent` uses React Native `Modal`, not a positioned view. Put a
`DialogTitle` in it for the default initial screen reader focus, or pass
`initialFocusRef` to another accessible native view. `returnFocusRef` overrides
the trigger as the return target. Content does not group its controls into a
single accessibility element. Native Modal owns background isolation. Dismissal
uses the same cancellable callback as its trigger and close button. Android
focus returns on the next animation frame after closing; iOS waits for native
modal dismissal. A target that is unmounted cannot receive focus.

Give standalone controls an accessible name. `DialogDescription` supplies visible
supporting text; it does not create an ARIA description relationship. React Native
does not offer the same cross-platform relationship support as a browser.

`useAccessibilityPreferences` starts with reduced motion enabled until the
platform answers. It ignores late initial answers after a preference event and
removes listeners on unmount. The SDK adds no animations. App animations should
respect the hook's `reduceMotionEnabled` value. `announceNative` delegates to
`AccessibilityInfo.announceForAccessibility`; avoid announcing every slider step
or keystroke, since the native control already announces its value.

## Verification and remaining work

Run from the repository root:

```sh
bash scripts/test-slot.sh pnpm --filter @ui-sdk/react-native test
pnpm --filter @ui-sdk/react-native typecheck
pnpm --filter @ui-sdk/react-native build
```

Native-renderer tests exercise roles, states, value changes, cancellation,
hidden descendants, touch adjustment, modal dismissal, and subscription cleanup.
These tests do not run VoiceOver or TalkBack and do not certify accessibility.
Device validation must check traversal, modal isolation and focus restoration,
large text, RTL, hardware keyboards, Switch Control, and reduced motion on both
platforms before a production release.

Validation on December 6, 2026:

- The native suite passes 23 tests, and the DOM-free core suite passes 14 tests.
  The complete core suite passes 5,396 tests.
- Repository lint, formatting, workspace type checks, package builds, packed
  consumers, and example builds pass. The packed native consumer checks all 14
  package entries with no DOM library in its TypeScript configuration.
- Both iOS and Android production JavaScript exports compile. Simulator and
  emulator checks confirm named controls, checked state changes, modal background
  isolation, dialog descriptions, and closing the modal. An iOS tab change also
  updates its selected state and visible panel.
- The wider package unit run has one failure in the web adapter's
  `collapsible-quiet-complete.test.ts`; that test passes when rerun alone.
- The browser regression run initially could not launch Chromium. After
  installing it, the rerun encounters an unresolved assertion in the unchanged
  Vue `dialog.patterns.spec.ts` case for a persistent top-layer overlay. The run
  was stopped after that failure; the complete browser suite has not passed.
  No upstream baseline comparison has established whether it is pre-existing.
- VoiceOver and TalkBack speech, external keyboards, large text, and Switch
  Control have not been validated by a person. Accessibility tree inspection
  and renderer assertions are not substitutes for those checks.

The remaining web components and behaviors still need native designs and ports:
alert dialog, autocomplete, avatar, calendar, carousel, color picker,
combobox, command, date input and picker, drawer, field, file input, hover card,
image and cropper, listbox, menu and menubar, meter, navigation menu, number and
OTP inputs, overlays, pagination, password input, popover, rating, resizable,
scroll area, segmented control, select, separator, shortcuts, text match,
time input, timeline, toast, token input, toolbar, tooltip, tree, trigger menu,
and waterfall. Dragging, positioning, virtualization, native keyboard navigation,
and agent inspection also need host contracts. Web-only patterns should not be
exported as aliases to unrelated native controls.

References: [React Native accessibility](https://reactnative.dev/docs/accessibility),
[AccessibilityInfo](https://reactnative.dev/docs/accessibilityinfo), and
[Modal](https://reactnative.dev/docs/modal).

`toggleNativeDisclosure` in `@ui-sdk/core/native` computes the next accordion value list. `Accordion` takes arrays of item identifiers for `value` and `defaultValue`; set `multiple` to preserve other expanded items. Nested accordions own independent state.
