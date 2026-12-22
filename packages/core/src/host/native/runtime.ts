/** What `@ui-sdk/react-native` tells core about the device, since core never imports React Native. */
type NativeRuntime = {
  os: "ios" | "android" | (string & {})
  isRTL: () => boolean
}

let runtime: NativeRuntime | undefined

function provideNative(next: NativeRuntime) {
  runtime = next
}

const nativeRuntime = () => runtime

export { nativeRuntime, provideNative, type NativeRuntime }
