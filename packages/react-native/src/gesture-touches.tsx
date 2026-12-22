// Drags on the UI thread. A finger's moves are drawn there at once, from the
// motion core's drag gave, while JavaScript hears each it has time for. State
// has the last word: once it settles somewhere else, the drag follows state.
import * as React from "react"
import {
  GestureDetector,
  usePanGesture,
  type GestureTouchEvent,
} from "react-native-gesture-handler"
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated"
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets"
import type { Finger, Gestures, Live, TouchOptions } from "./gestures-context"
import { follow, isNear, type Motion, placeStyle, type Point } from "./motions"

const hosts = { view: Animated.View, image: Animated.Image }

// Frames state gets to catch up in before the app must have meant something else.
const patience = 3

const useLive: Gestures["useLive"] = (subscribe, read) => {
  const latest = React.useRef(read)
  React.useLayoutEffect(() => {
    latest.current = read
  })
  const [initial] = React.useState(read)
  const shown = useSharedValue(initial)
  const [live] = React.useState<Live>(() => ({
    shown,
    read: () => latest.current(),
    held: false,
  }))
  React.useLayoutEffect(() => {
    let drawn = initial
    const draw = () => {
      const next = live.read()
      if (live.held) {
        // Drawn again once the finger lets go, whatever it was before.
        drawn = []
      } else if (
        next.length !== drawn.length ||
        next.some((value, at) => value !== drawn[at])
      ) {
        drawn = next
        shown.set(next)
      }
    }
    draw()
    return subscribe(draw)
  }, [subscribe, live, shown, initial])
  return live
}

const useLivePart: Gestures["useLivePart"] = (live, place) => {
  const key = JSON.stringify(place)
  const spot = React.useMemo(() => place, [key])
  const shown = live?.shown
  const style = useAnimatedStyle(() =>
    shown ? placeStyle(spot, shown.get()) : {}
  )
  return live ? { hosts, style } : undefined
}

type Message = {
  /** The fingers down, in the window. */
  fingers: Finger[]
  canceled: boolean
  /** Which set of fingers this is, since each moves things its own way. */
  turn: number
  /** Where the first finger is on the element, as it lands. */
  local?: Point
}

/** The drag's JavaScript side: tells core of each step, and gives the UI thread the motion back. */
function createDriver(
  options: { current: TouchOptions },
  originOf: () => Point | null,
  give: (motion: Motion | null, offset: Point, turn: number) => void,
  ready: () => void
) {
  let offset: Point = { x: 0, y: 0 }
  let motion: Motion | null = null
  let turn = -1
  let isDown = false
  let hasLeft = false
  let frame: number | undefined
  let misses = 0
  // Where the last steps lead, newest last, and what state was a frame ago.
  let expected: number[][] = []
  let before: number[] = []

  const letGo = () => {
    const { live } = options.current
    if (live) {
      live.held = false
      live.shown.set(live.read())
    }
  }
  const settle = () => {
    frame = undefined
    const now = options.current.live?.read() ?? []
    const by = motion
    const isAt = (to: number[]) => !!by && isNear(by, to, now)
    const hasMoved = now.some((value, at) => value !== before[at])
    before = now
    if (expected.slice(-1).some(isAt)) {
      misses = 0
    } else {
      // A controlled value comes a render late, so it may be on its way through where the finger was.
      misses = hasMoved && expected.some(isAt) ? 0 : misses + 1
      if (misses < patience) {
        frame = requestAnimationFrame(settle)
        return
      }
      hasLeft = true
      give(null, offset, turn)
      letGo()
    }
    if (!isDown) {
      motion = null
      letGo()
    }
  }

  return {
    hear({ fingers, canceled, turn: next, local }: Message) {
      const { follow: tell, motion: makeMotion, live } = options.current
      const origin = local && originOf()
      if (origin) {
        const [first] = fingers
        offset = {
          x: origin.x + local.x - first.x,
          y: origin.y + local.y - first.y,
        }
        hasLeft = false
        motion = null
        misses = 0
        expected = []
      }
      const points = fingers.map(({ x, y, id }) => ({
        x: x + offset.x,
        y: y + offset.y,
        id,
      }))
      tell(points, canceled)
      isDown = points.length > 0
      if (live && isDown && !hasLeft) {
        if (motion && turn === next) {
          expected = [...expected.slice(-2), follow(motion, points)]
        } else {
          motion = makeMotion?.(points) ?? null
          turn = next
          if (motion) {
            live.held = true
            expected = [follow(motion, points)]
            give(motion, offset, turn)
          }
        }
      }
      if (live?.held) {
        frame ??= requestAnimationFrame(settle)
      }
      ready()
    },
    stop() {
      if (frame !== undefined) {
        cancelAnimationFrame(frame)
      }
      if (isDown) {
        isDown = false
        options.current.follow([], true)
      }
      if (options.current.live) {
        options.current.live.held = false
      }
    },
  }
}

const useTouches: Gestures["useTouches"] = (ref, options) => {
  const latest = React.useRef(options)
  React.useLayoutEffect(() => {
    latest.current = options
  })
  const { disabled, hitSlop, live, single = false } = options
  const spare = useSharedValue<number[]>([])
  const shown = live?.shown ?? spare
  const motion = useSharedValue<Motion | null>(null)
  const offset = useSharedValue<Point>({ x: 0, y: 0 })
  const turn = useSharedValue(0)
  const down = useSharedValue<Finger[]>([])
  const isBusy = useSharedValue(false)
  const waiting = useSharedValue<Finger[] | null>(null)

  const [{ callbacks, stop }] = React.useState(() => {
    const { hear, stop } = createDriver(
      latest,
      () => {
        const el = ref.current as HTMLElement | null
        const box = el?.getBoundingClientRect()
        return box ? { x: box.left, y: box.top } : null
      },
      (...given) => scheduleOnUI(take, ...given),
      () => scheduleOnUI(next)
    )
    const draw = () => {
      "worklet"
      const by = motion.get()
      const fingers = down.get()
      if (by && fingers.length) {
        const { x, y } = offset.get()
        const points = fingers.map((at) => ({ x: at.x + x, y: at.y + y }))
        shown.set(follow(by, points))
      }
    }
    const take = (given: Motion | null, at: Point, of: number) => {
      "worklet"
      if (of === turn.get()) {
        motion.set(given)
        offset.set(at)
        draw()
      }
    }
    const next = () => {
      "worklet"
      const fingers = waiting.get()
      if (fingers) {
        waiting.set(null)
        scheduleOnRN(hear, { fingers, canceled: false, turn: turn.get() })
      } else {
        isBusy.set(false)
      }
    }
    const move = (fingers: Finger[]) => {
      "worklet"
      down.set(fingers)
      draw()
      if (isBusy.get()) {
        waiting.set(fingers)
      } else {
        isBusy.set(true)
        scheduleOnRN(hear, { fingers, canceled: false, turn: turn.get() })
      }
    }
    // Fingers that come or go are never skipped, nor where they were by then.
    const change = (fingers: Finger[], canceled: boolean, local?: Point) => {
      "worklet"
      const last = turn.get()
      const missed = waiting.get()
      if (missed) {
        waiting.set(null)
        scheduleOnRN(hear, { fingers: missed, canceled: false, turn: last })
      }
      down.set(fingers)
      motion.set(null)
      turn.set(last + 1)
      isBusy.set(true)
      scheduleOnRN(hear, { fingers, canceled, turn: last + 1, local })
    }
    const touch = (
      { allTouches, changedTouches }: GestureTouchEvent,
      kind: "down" | "move" | "up"
    ) => {
      "worklet"
      const before = down.get()
      const still =
        kind === "up"
          ? allTouches.filter(
              ({ id }) => !changedTouches.some((lifted) => lifted.id === id)
            )
          : allTouches
      // One finger drags from its press to its end, and another never takes over.
      if (single && !before.length && (kind !== "down" || still.length > 1)) {
        return
      }
      const own =
        single && before.length
          ? still.filter(({ id }) => id === before[0].id)
          : still
      const fingers = own.map(({ id, absoluteX, absoluteY }) => ({
        id,
        x: absoluteX,
        y: absoluteY,
      }))
      if (
        fingers.length !== before.length ||
        fingers.some(({ id }, at) => id !== before[at].id)
      ) {
        change(
          fingers,
          false,
          before.length ? undefined : { x: own[0].x, y: own[0].y }
        )
      } else if (fingers.length) {
        move(fingers)
      }
    }
    const cancel = () => {
      "worklet"
      if (down.get().length) {
        change([], true)
      }
    }
    return {
      stop,
      callbacks: {
        cancel,
        down(event: GestureTouchEvent) {
          "worklet"
          touch(event, "down")
        },
        move(event: GestureTouchEvent) {
          "worklet"
          touch(event, "move")
        },
        up(event: GestureTouchEvent) {
          "worklet"
          touch(event, "up")
        },
      },
    }
  })
  React.useEffect(() => stop, [stop])
  const gesture = usePanGesture({
    enabled: !disabled,
    minDistance: 0,
    hitSlop,
    onTouchesDown: callbacks.down,
    onTouchesMove: callbacks.move,
    onTouchesUp: callbacks.up,
    onTouchesCancel: callbacks.cancel,
    // A finger's lift comes before this, so one still down was cut short.
    onFinalize: callbacks.cancel,
  })
  return (element) => (
    <GestureDetector gesture={gesture}>
      {element as React.ReactElement}
    </GestureDetector>
  )
}

export { useLive, useLivePart, useTouches }
