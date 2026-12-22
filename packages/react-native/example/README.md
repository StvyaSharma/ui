# React Native example

An Expo app with every component on a screen, for trying a change on a device. Each callback logs to the screen, and what a test presses has a `testID`.

It isn't in the pnpm workspace, so it installs its own copies with npm. Metro reads `core` and `react-native` from source.

```bash
pnpm install # From the repo's root.
cd packages/react-native/example
npm install
npm run ios # Or npm run android.
```
