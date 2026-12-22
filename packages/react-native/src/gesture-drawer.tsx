import * as React from "react"
import { GestureDetector, usePanGesture } from "react-native-gesture-handler"
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated"
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets"
import {
  type DrawerSheetProps,
  holdBack,
  type MoveSheet,
  places,
  settleAt,
  spring,
  useEdge,
  useSheet,
} from "./drawer-sheet"
import { useReducedMotion } from "./motion"
import { pressEvent } from "./press-event"

// Farther than a ScrollView inside needs, so its own scrolling comes first.
const reach: [number, number] = [-15, 15]
const anywhere: [number, number] = [-1e5, 1e5]

/** The drawer's sheet, dragged and settled on the UI thread. */
function DrawerSheet({
  children,
  side: sideOption,
  ...props
}: DrawerSheetProps) {
  const edge = useEdge(sideOption)
  const { side, vertical, away, container } = edge
  const isReduced = useReducedMotion()
  const hidden = useSharedValue(container)
  const from = useSharedValue(0)
  const goal = React.useRef({
    to: container,
    done: undefined as (() => void) | undefined,
  })

  const [glide] = React.useState(() => {
    const arrived = (to: number) => {
      const { done, to: latest } = goal.current
      if (to === latest) {
        goal.current.done = undefined
        done?.()
      }
    }
    return (to: number, velocity: number, isInstant: boolean) => {
      "worklet"
      const settled = (finished?: boolean) => {
        "worklet"
        if (finished) {
          scheduleOnRN(arrived, to)
        }
      }
      hidden.set(
        isInstant
          ? withTiming(to, { duration: 0 }, settled)
          : withSpring(to, { ...spring, velocity }, settled)
      )
    }
  })
  const moveTo: MoveSheet = (to, velocity = 0, done) => {
    const isUnderWay = goal.current.to === to
    goal.current = { to, done }
    if (!isUnderWay) {
      scheduleOnUI(glide, to, velocity * 1000, isReduced)
    }
  }
  const sheet = useSheet(props, edge, moveTo)
  const { size, extents, dismissible } = sheet

  const latest = React.useRef(sheet)
  React.useLayoutEffect(() => {
    latest.current = sheet
  })
  const [{ start, release }] = React.useState(() => ({
    start: () => latest.current.start(),
    release(target: number, velocity: number, started: number | null) {
      // Already on its way there, unless the drawer refuses.
      goal.current = { to: started ?? NaN, done: undefined }
      latest.current.release(target, velocity, pressEvent())
    },
  }))
  const along = ({ x, y }: { x: number; y: number }) => {
    "worklet"
    return (vertical ? y : x) * away
  }
  const pan = usePanGesture({
    activeOffsetX: vertical ? anywhere : reach,
    activeOffsetY: vertical ? reach : anywhere,
    failOffsetX: vertical ? reach : anywhere,
    failOffsetY: vertical ? anywhere : reach,
    onActivate(event) {
      "worklet"
      cancelAnimation(hidden)
      const { translationX: x, translationY: y } = event
      from.set(hidden.get() - along({ x, y }))
      scheduleOnRN(start)
    },
    onUpdate({ translationX: x, translationY: y }) {
      "worklet"
      hidden.set(holdBack(from.get() + along({ x, y }), size, extents))
    },
    onDeactivate(event) {
      "worklet"
      const { translationX, translationY, velocityX, velocityY } = event
      const moved = along({ x: translationX, y: translationY })
      const velocity = along({ x: velocityX, y: velocityY }) / 1000
      const target = settleAt(size - from.get() - moved, velocity, extents)
      const to = target < 0 ? size : size - extents[target]
      const isAllowed = target >= 0 || dismissible
      if (isAllowed) {
        glide(to, velocity * 1000, isReduced)
      }
      scheduleOnRN(release, target, velocity, isAllowed ? to : null)
    },
  })
  const style = useAnimatedStyle(() => {
    const distance = hidden.get() * away
    return {
      transform: [
        vertical ? { translateY: distance } : { translateX: distance },
      ],
    }
  })
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        testID="ui-sdk-sheet"
        collapsable={false}
        onLayout={sheet.onLayout}
        style={[places(side), style]}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  )
}

export { DrawerSheet }
