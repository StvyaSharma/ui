import * as React from "react"
import type { PrimitiveHandle } from "./use-primitive"

const noop = () => () => {}

/** Renders again when the group an item sits in changes, so the item reads its new value. */
function useFollow(group: PrimitiveHandle<any> | null) {
  const { instance } = group ?? {}
  React.useSyncExternalStore(instance ? instance.subscribe : noop, () =>
    instance?.get()
  )
}

export { useFollow }
