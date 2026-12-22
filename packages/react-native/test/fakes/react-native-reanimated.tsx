// Shared values draw as they're set, and animations finish at once.
import * as React from "react"
import { Image, View } from "react-native"

type Done = (finished: boolean) => void

class Animation {
  constructor(
    public to: unknown,
    public done?: Done
  ) {}
}

const animate = (to: unknown, _config?: object, done?: Done) =>
  new Animation(to, done)

const listeners = new Set<() => void>()
let version = 0

function useSharedValue(initial: unknown) {
  const [shared] = React.useState(() => {
    let value = initial
    return {
      get: () => value,
      set(next: unknown) {
        value = next instanceof Animation ? next.to : next
        version++
        listeners.forEach((listener) => listener())
        if (next instanceof Animation) {
          next.done?.(true)
        }
      },
    }
  })
  return shared
}

function useAnimatedStyle(style: () => object) {
  React.useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => version
  )
  return style()
}

const cancelAnimation = () => {}

export default { View, Image }
export {
  animate as withSpring,
  animate as withTiming,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
}
