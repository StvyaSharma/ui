import {
  swipeDirections,
  swipeOffset,
  swipeOutcome,
} from "@ui-sdk/core/renderer/native"
import type { toastRegion } from "@ui-sdk/core/toast"
import * as React from "react"
import { Animated, I18nManager, PanResponder } from "react-native"
import { useRead } from "./follow"
import { pressEvent } from "./press-event"
import type { PrimitiveHandle } from "./use-primitive"

type ToastSwipeProps = {
  region: PrimitiveHandle<typeof toastRegion>
  id: string
  isDismissible: boolean
  children: React.ReactNode
}

/** Which ways a swipe closes a toast, and what core hears of one. */
function useSwipe({ region, id }: Pick<ToastSwipeProps, "region" | "id">) {
  const { api, instance } = region
  const side = useRead(instance, (state) => state.side)
  const align = useRead(instance, (state) => state.align)
  // A toast that goes mid-swipe hears no release.
  React.useEffect(() => () => api.resume("swipe"), [api])
  return {
    directions: swipeDirections(side, align, I18nManager.isRTL),
    start: () => api.pause("swipe"),
    /** Ends a swipe, and returns whether the toast goes. */
    end(dismisses: boolean) {
      api.resume("swipe")
      return dismisses && api.internal.close(id, "swipe", pressEvent())
    },
  }
}

const isAcross = (direction: string) => {
  "worklet"
  return direction === "left" || direction === "right"
}

function ResponderSwipe({
  isDismissible,
  children,
  ...props
}: ToastSwipeProps) {
  const swipe = useSwipe(props)
  const latest = React.useRef({ isDismissible, swipe })
  React.useLayoutEffect(() => {
    latest.current = { isDismissible, swipe }
  })
  const [offset] = React.useState(() => new Animated.ValueXY())
  const [pan] = React.useState(() => {
    const axisOf = (x: number, y: number) =>
      Math.abs(x) > Math.abs(y) ? "x" : "y"
    let axis: "x" | "y" = "y"
    const end = (
      isLift: boolean,
      { dx, dy, vx, vy }: { dx: number; dy: number; vx: number; vy: number }
    ) => {
      const { directions, end: finish } = latest.current.swipe
      const direction =
        isLift &&
        swipeOutcome({
          x: axis === "x" ? dx : 0,
          y: axis === "y" ? dy : 0,
          velocityX: vx,
          velocityY: vy,
          directions,
        })
      if (!finish(!!direction)) {
        Animated.spring(offset, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
        }).start()
      }
    }
    return PanResponder.create({
      onMoveShouldSetPanResponder(_, { dx, dy }) {
        axis = axisOf(dx, dy)
        const { isDismissible: isOn, swipe } = latest.current
        return (
          isOn &&
          swipe.directions.some((way) => isAcross(way) === (axis === "x")) &&
          Math.max(Math.abs(dx), Math.abs(dy)) > 8
        )
      },
      onPanResponderGrant: () => latest.current.swipe.start(),
      onPanResponderMove: (_, { dx, dy }) =>
        offset.setValue(
          swipeOffset(dx, dy, axis, latest.current.swipe.directions)
        ),
      onPanResponderRelease: (_, gesture) => end(true, gesture),
      onPanResponderTerminate: (_, gesture) => end(false, gesture),
    })
  })
  return (
    <Animated.View
      {...pan.panHandlers}
      style={{ transform: offset.getTranslateTransform() }}
    >
      {children}
    </Animated.View>
  )
}

export { isAcross, ResponderSwipe, type ToastSwipeProps, useSwipe }
