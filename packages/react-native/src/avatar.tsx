import {
  avatar,
  type AvatarOptions,
  type AvatarState,
} from "@ui-sdk/core/avatar"
import * as React from "react"
import { StyleSheet } from "react-native"
import {
  createParts,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(avatar, { fallback: "view" })

/**
 * A person's image, and a fallback until it loads or when it can't.
 * @experimental
 */
function Avatar({
  onLoadingStatusChange,
  debug,
  ...props
}: AvatarOptions & PartProps<"view", AvatarState>) {
  const handle = usePrimitive(avatar, { onLoadingStatusChange, debug })
  React.useEffect(() => handle.api.internal.startDelay(), [handle.api])
  return usePart(handle, "root", {}, props, "view")
}

/**
 * The image. It stays out of sight until it has loaded, and `alt` names it then.
 * @experimental
 */
function AvatarImage({
  source,
  onLoad,
  onError,
  style,
  ...props
}: PartProps<"image", AvatarState>) {
  const { report, startLoading } = useHandle(avatar).api.internal
  const key = JSON.stringify(source)
  React.useEffect(() => {
    if (source) {
      startLoading()
    }
    return () => void report("idle", "src-change")
  }, [key, report, startLoading])
  return usePart(
    avatar,
    "image",
    {},
    {
      ...props,
      source,
      style: (state) => [
        typeof style === "function" ? style(state) : style,
        state.loadingStatus !== "loaded" && styles.loading,
      ],
      onLoad: (event) => {
        onLoad?.(event)
        report("loaded", "image-load")
      },
      onError: (event) => {
        onError?.(event)
        report("error", "image-error")
      },
    },
    "image"
  )
}

const styles = StyleSheet.create({
  loading: { position: "absolute", opacity: 0 },
})

/**
 * Shown while there's no loaded image, like the person's initials.
 * @experimental
 */
const AvatarFallback = parts.Fallback

export type {
  AvatarFallbackProps,
  AvatarLoadingStatus,
  AvatarLoadingStatusChangeReason,
  AvatarOptions,
  AvatarPrimitive,
  AvatarState,
} from "@ui-sdk/core/avatar"

export { Avatar, AvatarFallback, AvatarImage }
