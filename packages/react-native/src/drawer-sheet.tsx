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
  useWindowDimensions,
  type GestureResponderEvent,
  type LayoutChangeEvent,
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
    return {
      position: "absolute",
      start: 0,
      end: 0,
      [side]: 0,
      maxHeight: "100%",
    } as ViewStyle
  }
  // React Native swaps `left` and `right` in right to left.
  const atStart = (side === "left") !== I18nManager.isRTL
  return {
    position: "absolute",
    top: 0,
    bottom: 0,
    [atStart ? "start" : "end"]: 0,
    maxWidth: "100%",
  } as ViewStyle
}

type DrawerSheetProps = Pick<DrawerOptions, "side" | "dismissible"> & {
  handle: PrimitiveHandle<typeof drawer>
  snapPoints?: DrawerOptions["snapPoints"] | typeof contentOnly
  children: React.ReactNode
}

/** Moves the sheet until `to` pixels of it are hidden past its edge, then calls `done`. */
type MoveSheet = (to: number, velocity?: number, done?: () => void) => void

/** Where the sheet's edge is, and how much room it has. */
function useEdge(option: DrawerOptions["side"]) {
  const side = edgeOf(option)
  const vertical = side === "top" || side === "bottom"
  const window = useWindowDimensions()
  const height = useVisibleHeight(window.height)
  return {
    side,
    vertical,
    // Which way along its axis closes it.
    away: side === "bottom" || side === "right" ? 1 : -1,
    container: vertical ? height : window.width,
  }
}

/** Follows the drawer's state with `moveTo`, and gives what a drag needs to pick where it settles. */
function useSheet(
  {
    handle,
    snapPoints = contentOnly,
    dismissible = true,
  }: Omit<DrawerSheetProps, "children">,
  { side, vertical, container }: ReturnType<typeof useEdge>,
  moveTo: MoveSheet
) {
  const { events, dismissal } = handle.api.internal
  const { instance } = handle
  const [size, setSize] = React.useState(0)
  const snapPoint = React.useSyncExternalStore(
    instance.subscribe,
    () => instance.get().snapPoint
  )
  const open = React.useSyncExternalStore(
    instance.subscribe,
    () => instance.get().open
  )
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

  const settle = (velocity?: number) => {
    const { snapPoint: point, open: isOpen } = instance.get()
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

  return {
    size,
    extents: resolved.map(({ extent }) => extent),
    dismissible,
    onLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
      setSize(vertical ? layout.height : layout.width),
    start: () => events.drag(true),
    /** Ends a drag at a snap point by its place in `extents`, or at -1 for closed. */
    release(target: number, velocity: number, source: Event) {
      events.drag(false)
      if (target >= 0) {
        events.snap(resolved[target].value, "swipe", source)
      } else if (dismissible) {
        events.dismiss(source)
      } else {
        dismissal.sheet.onDismissAttempt(source)
      }
      // To where the drawer says it is now, which a refused change leaves as it was.
      settle(velocity)
    },
  }
}

/** Where a sheet let go of with `shown` pixels in view settles, as a place in `extents`, or -1 for closed. */
function settleAt(shown: number, velocity: number, extents: readonly number[]) {
  "worklet"
  return (
    chooseSnapTarget({
      extent: shown,
      velocity: -velocity,
      candidates: [0, ...extents],
      rate: 0.99,
      minFlingVelocity: 0.5,
      skipSnapPoints: true,
    }) - 1
  )
}

/** Past its largest snap point it follows the finger less and less. */
function holdBack(to: number, size: number, extents: readonly number[]) {
  "worklet"
  const least = size - (extents[extents.length - 1] ?? size)
  return to < least ? least - 4 * Math.log1p((least - to) / 4) : to
}

const spring = { stiffness: 340, damping: 37, mass: 1, overshootClamping: true }

/** Slides the drawer's content in from its edge, and lets a finger move it between snap points or away. */
function DrawerSheet({
  children,
  side: sideOption,
  ...props
}: DrawerSheetProps) {
  const edge = useEdge(sideOption)
  const { side, vertical, away, container } = edge
  const isReduced = useReducedMotion()
  // How far it's pushed out of sight past its edge.
  const [hidden] = React.useState(() => new Animated.Value(container))
  const at = React.useRef(container)
  const moveTo: MoveSheet = (to, velocity = 0, done) => {
    at.current = to
    const settled = ({ finished }: { finished: boolean }) => {
      if (finished) {
        done?.()
      }
    }
    const goal = { toValue: to, useNativeDriver: true }
    if (isReduced) {
      Animated.timing(hidden, { ...goal, duration: 0 }).start(settled)
    } else {
      Animated.spring(hidden, { ...goal, ...spring, velocity }).start(settled)
    }
  }
  const sheet = useSheet(props, edge, moveTo)

  const latest = React.useRef({ sheet, vertical, away })
  React.useLayoutEffect(() => {
    latest.current = { sheet, vertical, away }
  })
  const [pan] = React.useState(() => {
    const along = (x: number, y: number) =>
      (latest.current.vertical ? y : x) * latest.current.away
    const finish = (
      event: GestureResponderEvent,
      { dx, dy, vx, vy }: { dx: number; dy: number; vx: number; vy: number }
    ) => {
      const { size, extents, release } = latest.current.sheet
      const shown = size - at.current - along(dx, dy)
      const speed = along(vx, vy)
      release(settleAt(shown, speed, extents), speed, pressEvent(event))
    }
    return PanResponder.create({
      onMoveShouldSetPanResponder(_, { dx, dy }) {
        const [along, across] = latest.current.vertical ? [dy, dx] : [dx, dy]
        return Math.abs(along) > 8 && Math.abs(along) > Math.abs(across)
      },
      onPanResponderGrant: () => latest.current.sheet.start(),
      onPanResponderMove(_, { dx, dy }) {
        const { size, extents } = latest.current.sheet
        hidden.setValue(holdBack(at.current + along(dx, dy), size, extents))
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
      onLayout={sheet.onLayout}
      style={[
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

export {
  DrawerSheet,
  type DrawerSheetProps,
  holdBack,
  type MoveSheet,
  places,
  settleAt,
  spring,
  useEdge,
  useSheet,
}
