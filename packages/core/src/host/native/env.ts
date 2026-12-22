import { nativeRuntime } from "./runtime"

const isBrowser = false

const isIOS = () => nativeRuntime()?.os === "ios"

const isAndroid = () => nativeRuntime()?.os === "android"

const isRTL = (_el?: unknown) => nativeRuntime()?.isRTL() ?? false

const cssSupports = (_property: string, _value: string) => false

export { cssSupports, isAndroid, isBrowser, isIOS, isRTL }
