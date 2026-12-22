import type * as React from "react"
import { View } from "react-native"

/** Holds its gesture where `fingersOn` finds it. */
const GestureDetector = ({
  gesture,
  children,
}: {
  gesture: object
  children: React.ReactNode
}) => <View {...{ gesture }}>{children}</View>

const usePanGesture = (config: object) => config

export { GestureDetector, View as GestureHandlerRootView, usePanGesture }
