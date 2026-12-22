import { nativeRuntime } from "./runtime"

const isBrowser = false

const isIOS = () => nativeRuntime()?.os === "ios"

const isAndroid = () => nativeRuntime()?.os === "android"

const isRTL = (_el?: unknown) => nativeRuntime()?.isRTL() ?? false

const cssSupports = (_property: string, _value: string) => false

let locale: string | undefined
const deviceLocale = () =>
  (locale ??= Intl.DateTimeFormat().resolvedOptions().locale)

export { cssSupports, deviceLocale, isAndroid, isBrowser, isIOS, isRTL }
