import { swipeOffset, swipeOutcome } from "@ui-sdk/core/renderer/native"
import * as React from "react"
import { GestureDetector, usePanGesture } from "react-native-gesture-handler"
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"
import { isAcross, type ToastSwipeProps, useSwipe } from "./toast-swipe"

const reach: [number, number] = [-8, 8]
const anywhere: [number, number] = [-1e5, 1e5]

/** A toast's swipe on the UI thread. */
function ToastSwipe({ isDismissible, children, ...props }: ToastSwipeProps) {
  const swipe = useSwipe(props)
  const { directions } = swipe
  const offset = useSharedValue({ x: 0, y: 0 })
  const axis = useSharedValue<"x" | "y">("y")
  const latest = React.useRef(swipe)
  React.useLayoutEffect(() => {
    latest.current = swipe
  })
  const [{ start, finish }] = React.useState(() => ({
    start: () => latest.current.start(),
    finish(dismisses: boolean) {
      if (!latest.current.end(dismisses)) {
        offset.set(withSpring({ x: 0, y: 0 }))
      }
    },
  }))
  const goesAcross = directions.some(isAcross)
  const goesDown = directions.some((direction) => !isAcross(direction))
  const pan = usePanGesture({
    enabled: isDismissible,
    activeOffsetX: goesAcross ? reach : anywhere,
    activeOffsetY: goesDown ? reach : anywhere,
    failOffsetX: goesAcross ? anywhere : reach,
    failOffsetY: goesDown ? anywhere : reach,
    onActivate({ translationX: x, translationY: y }) {
      "worklet"
      axis.set(Math.abs(x) > Math.abs(y) ? "x" : "y")
      scheduleOnRN(start)
    },
    onUpdate({ translationX: x, translationY: y }) {
      "worklet"
      offset.set(swipeOffset(x, y, axis.get(), directions))
    },
    onDeactivate({ canceled, ...event }) {
      "worklet"
      const isSideways = axis.get() === "x"
      const direction = swipeOutcome({
        x: isSideways ? event.translationX : 0,
        y: isSideways ? 0 : event.translationY,
        velocityX: event.velocityX / 1000,
        velocityY: event.velocityY / 1000,
        directions,
      })
      scheduleOnRN(finish, !canceled && direction !== null)
    },
  })
  const style = useAnimatedStyle(() => {
    const { x, y } = offset.get()
    return { transform: [{ translateX: x }, { translateY: y }] }
  })
  return (
    <GestureDetector gesture={pan}>
      <Animated.View collapsable={false} style={style}>
        {children}
      </Animated.View>
    </GestureDetector>
  )
}

export { ToastSwipe }
