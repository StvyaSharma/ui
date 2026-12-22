import type { drawer, DrawerOptions } from "@ui-sdk/core/drawer"
import {
  chooseSnapTarget,
  findSnapIndex,
  resolveSnapPoints,
} from "@ui-sdk/core/renderer/native"
import * as React from "react"
import {
  Animated,
  I18nManager,
  PanResponder,
  StyleSheet,
  useWindowDimensions,
  type GestureResponderEvent,
  type ViewStyle,
} from "react-native"
import { useReducedMotion } from "./motion"
import { useVisibleHeight } from "./popup"
import { pressEvent } from "./press-event"
import type { PrimitiveHandle } from "./use-primitive"

type Side = "top" | "right" | "bottom" | "left"

const contentOnly = ["content"] as const

/** The screen edge a drawer's `side` names, with `start` and `end` resolved. */
function edgeOf(side: DrawerOptions["side"] = "bottom") {
  if (side === "start" || side === "end") {
    return (side === "start") === I18nManager.isRTL ? "right" : "left"
  }
  return side as Side
}

const places = (side: Side) => {
  if (side === "top" || side === "bottom") {
    return { start: 0, end: 0, [side]: 0, maxHeight: "100%" } as ViewStyle
  }
  // React Native swaps `left` and `right` in right to left.
  const atStart = (side === "left") !== I18nManager.isRTL
  return {
    top: 0,
    bottom: 0,
    [atStart ? "start" : "end"]: 0,
    maxWidth: "100%",
  } as ViewStyle
}

/** Slides the drawer's content in from its edge, and lets a finger move it between snap points or away. */
function DrawerSheet({
  handle,
  side: sideOption,
  snapPoints = contentOnly,
  dismissible = true,
  children,
}: Pick<DrawerOptions, "side" | "dismissible"> & {
  handle: PrimitiveHandle<typeof drawer>
  snapPoints?: DrawerOptions["snapPoints"] | typeof contentOnly
  children: React.ReactNode
}) {
  const side = edgeOf(sideOption)
  const vertical = side === "top" || side === "bottom"
  // Which way along its axis closes it.
  const away = side === "bottom" || side === "right" ? 1 : -1
  const { events } = handle.api.internal
  const window = useWindowDimensions()
  const height = useVisibleHeight(window.height)
  const container = vertical ? height : window.width
  const isReduced = useReducedMotion()
  const [size, setSize] = React.useState(0)
  // How far it's pushed out of sight past its edge.
  const [hidden] = React.useState(() => new Animated.Value(container))
  const at = React.useRef(container)
  const { instance } = handle
  const read = () => instance.get()
  const snapPoint = React.useSyncExternalStore(
    instance.subscribe,
    () => read().snapPoint
  )
  const open = React.useSyncExternalStore(instance.subscribe, () => read().open)
  const key = snapPoints.join()
  const resolved = React.useMemo(
    () =>
      resolveSnapPoints(snapPoints, {
        container,
        content: size,
        rootFontSize: 16,
      }),
    [key, container, size]
  )

  const moveTo = (to: number, velocity = 0, done?: () => void) => {
    at.current = to
    const settled = ({ finished }: { finished: boolean }) => {
      if (finished) {
        done?.()
      }
    }
    if (isReduced) {
      Animated.timing(hidden, {
        toValue: to,
        duration: 0,
        useNativeDriver: true,
      }).start(settled)
      return
    }
    Animated.spring(hidden, {
      toValue: to,
      velocity,
      stiffness: 340,
      damping: 37,
      mass: 1,
      overshootClamping: true,
      useNativeDriver: true,
    }).start(settled)
  }

  const settle = (velocity?: number) => {
    const { snapPoint: point, open: isOpen } = read()
    const index = findSnapIndex(resolved, point)
    const rest = resolved[index < 0 ? resolved.length - 1 : index]
    if (!isOpen) {
      moveTo(size, velocity)
    } else if (rest) {
      moveTo(size - rest.extent, velocity, () => events.rest(rest.value))
    }
  }

  React.useLayoutEffect(() => {
    if (!size) {
      return
    }
    events.layout(side, resolved)
    settle()
  }, [resolved, side, snapPoint, open, size])

  const release = (
    event: GestureResponderEvent,
    moved: number,
    speed: number
  ) => {
    events.drag(false)
    const extents = resolved.map(({ extent }) => extent)
    const target = chooseSnapTarget({
      extent: size - at.current - moved,
      velocity: -speed,
      candidates: [0, ...extents],
      rate: 0.99,
      minFlingVelocity: 0.5,
      skipSnapPoints: true,
    })
    const source = pressEvent(event)
    if (target === 0) {
      if (dismissible) {
        events.dismiss(source)
      } else {
        handle.api.internal.dismissal.sheet.onDismissAttempt(source)
      }
    } else {
      events.snap(resolved[target - 1].value, "swipe", source)
    }
    // To where the drawer says it is now, which a refused change leaves as it was.
    settle(speed)
  }

  const latest = React.useRef({
    hidden,
    at,
    release,
    resolved,
    size,
    vertical,
    away,
  })
  React.useLayoutEffect(() => {
    latest.current = {
      hidden,
      at,
      release,
      resolved,
      size,
      vertical,
      away,
    }
  })
  const [pan] = React.useState(() => {
    const along = ({ dx, dy }: { dx: number; dy: number }) =>
      (latest.current.vertical ? dy : dx) * latest.current.away
    const finish = (
      event: GestureResponderEvent,
      gesture: { dx: number; dy: number; vx: number; vy: number }
    ) =>
      latest.current.release(
        event,
        along(gesture),
        along({ dx: gesture.vx, dy: gesture.vy })
      )
    return PanResponder.create({
      onMoveShouldSetPanResponder(_, { dx, dy }) {
        const [along, across] = latest.current.vertical ? [dy, dx] : [dx, dy]
        return Math.abs(along) > 8 && Math.abs(along) > Math.abs(across)
      },
      onPanResponderGrant: () => events.drag(true),
      onPanResponderMove(_, gesture) {
        const { size: full, resolved: points } = latest.current
        const least = full - (points.at(-1)?.extent ?? full)
        const to = latest.current.at.current + along(gesture)
        // Past its largest snap point it follows the finger less and less.
        hidden.setValue(
          to < least ? least - 4 * Math.log1p((least - to) / 4) : to
        )
      },
      onPanResponderRelease: finish,
      onPanResponderTerminate: finish,
    })
  })

  const distance = Animated.multiply(hidden, away)
  return (
    <Animated.View
      {...pan.panHandlers}
      testID="ui-sdk-sheet"
      onLayout={({ nativeEvent: { layout } }) =>
        setSize(vertical ? layout.height : layout.width)
      }
      style={[
        styles.sheet,
        places(side),
        {
          transform: [
            vertical ? { translateY: distance } : { translateX: distance },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({ sheet: { position: "absolute" } })

export { DrawerSheet }
