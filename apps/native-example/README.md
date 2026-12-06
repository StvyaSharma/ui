# Native example

A runnable Expo SDK 55 app exercising the native package directly from the
workspace. The app includes checkbox and switch state, text input, an adjustable
slider, tabs, a disclosure, and a native modal dialog.

From the repository root:

```sh
pnpm install
pnpm --filter native-example start
```

Open the app in an Expo Go build for SDK 55, or build a native development client.
Metro uses port 8087. A physical device needs a reachable LAN address. For an iOS
simulator on a host where localhost resolves only to IPv6, use:

```sh
REACT_NATIVE_PACKAGER_HOSTNAME=127.0.0.1 pnpm --filter native-example exec expo start --port 8087 --lan
```

Expo is pinned to 55.0.26 and its config-plugins dependency to 55.0.10 because
later SDK 55 backports fail this repository's pnpm trust policy. The policy stays
enabled. The SDK 55 CLI recommends React 19.2.0; the workspace uses React 19.2.3.
Both production bundle exports compile against that patch version.

```sh
pnpm --filter native-example typecheck
pnpm --filter native-example export:ios
pnpm --filter native-example export:android
```

The exported files are JavaScript bundles, not installed native binaries. For
accessibility verification, run the app on devices with VoiceOver and TalkBack.
Check named controls, checked and selected states, screen reader slider actions,
closed-panel isolation, modal traversal and focus restoration, larger text,
reduced motion, right-to-left layout, and external keyboard navigation.

The package's native-renderer tests run independently of Expo:

```sh
bash scripts/test-slot.sh pnpm --filter @ui-sdk/react-native test
```

## Token input example

`TokenInputExample.tsx` adapts the UI SDK Token Input mention demo to native
controls. Type `@` and filter people, choose a suggestion, continue typing, remove
individual mentions, and send to inspect the structured text/token array.
Duplicate mentions have separate identities. Named remove buttons and native
announcements expose additions and removals to assistive technology.

The native composer displays committed text and chips before its active text
field. Clear restarts the message. It does not implement the web editor's inline
caret model, token clipboard codec, deletion modes, shared undo, or trigger-menu
keyboard navigation. No message is sent over the network.
