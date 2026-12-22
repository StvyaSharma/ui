// Lets core's drags follow a finger, through React Native's responder system.
import type {
  BindDragOptions,
  BoxRect,
  NativePress,
} from "@ui-sdk/core/renderer/native"
import * as React from "react"
import type {
  GestureResponderEvent,
  GestureResponderHandlers,
} from "react-native"
import type { HostElement } from "./element-props"
import { useGestures, type Finger, type Live } from "./gestures-context"
import type { Motion, Point } from "./motions"
import { pressEvent } from "./press-event"

/** A finger's place, as the event core's pointer handlers read. */
function pointerEvent(
  native: GestureResponderEvent,
  {
    pageX,
    pageY,
    identifier,
  }: Pick<
    GestureResponderEvent["nativeEvent"],
    "pageX" | "pageY" | "identifier"
  > = native.nativeEvent
) {
  return Object.defineProperties(pressEvent(native), {
    type: { value: "pointermove" },
    isPrimary: { value: true },
    pointerId: { value: Number(identifier) || 0 },
    pointerType: { value: "touch" },
    clientX: { value: pageX },
    clientY: { value: pageY },
  }) as PointerEvent
}

type Follow = BindDragOptions & { x: number; y: number; started: boolean }

/** Props with a part's touch handlers, which run after the app's own and decide the answer. */
function withHandlers<Props extends object>(
  props: Props,
  handlers: GestureResponderHandlers
) {
  const own = props as Record<string, ((event: unknown) => void) | undefined>
  const merged = { ...props } as Record<string, unknown>
  for (const [name, handler] of Object.entries(handlers)) {
    merged[name] = own[name]
      ? (event: GestureResponderEvent) => {
          own[name]!(event)
          return handler(event)
        }
      : handler
  }
  return merged as Props
}

/** Hands one finger to core's drag: the press, then its moves and its end. */
function createFollower(press: (event: NativePress) => void) {
  let follow: Follow | undefined
  return {
    start(native: GestureResponderEvent) {
      const event = pointerEvent(native) as NativePress
      event.follow = (options) => {
        const { clientX: x, clientY: y } = event
        const own = { ...options, x, y, started: !options.onStart }
        follow = own
        return () => {
          if (follow === own) {
            follow = undefined
          }
        }
      }
      press(event)
    },
    move(event: PointerEvent) {
      if (!follow) {
        return
      }
      const { clientX: x, clientY: y } = event
      const far = follow.threshold ?? 0
      if (!follow.started) {
        if (Math.abs(x - follow.x) < far && Math.abs(y - follow.y) < far) {
          return
        }
        follow.started = true
        if (follow.onStart?.(event) === false) {
          follow = undefined
          return
        }
      }
      follow.onMove({
        x,
        y,
        movementX: x - follow.x,
        movementY: y - follow.y,
        locked: false,
        event,
      })
      if (follow) {
        follow.x = x
        follow.y = y
      }
    },
    end(native: GestureResponderEvent, identifier: number, canceled: boolean) {
      const ended = follow
      follow = undefined
      // The last finger up can be another one, so it ends where its own was.
      ended?.onEnd(
        pointerEvent(native, { pageX: ended.x, pageY: ended.y, identifier }),
        canceled
      )
    },
  }
}

/** A finger as React Native's responders report it, for one something else heard. */
const touchEvent = ({ x, y, id }: Finger) =>
  ({
    nativeEvent: { pageX: x, pageY: y, identifier: id },
  }) as unknown as GestureResponderEvent

const fingerEvent = (finger: Finger) => pointerEvent(touchEvent(finger))

/** A box the UI thread can take, which a `DOMRect` isn't. */
const plainBox = ({ left, top, width, height }: BoxRect) => ({
  left,
  top,
  width,
  height,
})

type DragOptions = {
  disabled?: boolean
  hitSlop?: number
  live?: Live | null
  /** What the drag moves, once the press reached core. */
  motion?: (at: Point) => Motion | null
}

/**
 * The handlers that hand a press to core's drag, like `onPointerDown` on the web, and then its moves and its
 * end. `ref` goes to the element the drag is measured against, and `wrap` around it.
 */
function useDrag(
  press: (event: NativePress, el: HTMLElement) => void,
  { disabled = false, hitSlop, live, motion }: DragOptions = {}
) {
  const ref = React.useRef<HostElement>(null)
  const latest = React.useRef({ press, disabled, motion })
  React.useLayoutEffect(() => {
    latest.current = { press, disabled, motion }
  })
  const { isOn, useTouches } = useGestures()
  const [{ handlers, follow }] = React.useState(() => {
    const follower = createFollower((event) => {
      if (ref.current) {
        latest.current.press(event, ref.current as unknown as HTMLElement)
      }
    })
    let finger: number | undefined
    return {
      follow([at]: Finger[], canceled: boolean) {
        if (!at) {
          if (finger !== undefined) {
            follower.end(
              touchEvent({ x: 0, y: 0, id: finger }),
              finger,
              canceled
            )
          }
          finger = undefined
        } else if (finger === undefined) {
          finger = at.id
          follower.start(touchEvent(at))
        } else {
          follower.move(fingerEvent(at))
        }
      },
      handlers: {
        // A disabled one leaves the finger to the ScrollView around it.
        onStartShouldSetResponder: () => !latest.current.disabled,
        onResponderTerminationRequest: () => false,
        onResponderGrant(native: GestureResponderEvent) {
          finger = Number(native.nativeEvent.identifier) || 0
          follower.start(native)
          // On Android, keeps a ScrollView around it from taking the finger.
          return true
        },
        onResponderMove(native: GestureResponderEvent) {
          const { nativeEvent } = native
          const isOwn = ({ identifier }: { identifier: unknown }) =>
            (Number(identifier) || 0) === finger
          const touch = isOwn(nativeEvent)
            ? nativeEvent
            : nativeEvent.changedTouches?.find(isOwn)
          if (touch) {
            follower.move(pointerEvent(native, touch))
          }
        },
        onResponderRelease: (native: GestureResponderEvent) =>
          follower.end(native, finger ?? 0, false),
        onResponderTerminate: (native: GestureResponderEvent) =>
          follower.end(native, finger ?? 0, true),
      },
    }
  })
  const wrap = useTouches(ref, {
    single: true,
    disabled,
    hitSlop,
    follow,
    live,
    motion: ([at]) => latest.current.motion?.(at) ?? null,
  })
  return {
    ref,
    wrap,
    /** Where the element is in the page. */
    box: () =>
      plainBox((ref.current as unknown as HTMLElement).getBoundingClientRect()),
    /** Props with the drag's handlers. */
    on: <Props extends object>(props: Props) =>
      isOn
        ? {
            collapsable: false,
            // Still takes the press, so nothing around it is pressed too.
            ...withHandlers(props, {
              onStartShouldSetResponder: handlers.onStartShouldSetResponder,
            }),
          }
        : withHandlers(props, handlers),
  }
}

/** The pressed place from an element's own corner, from 0 at its left and top. */
const isWithin = (
  {
    x,
    y,
    width,
    height,
  }: { x: number; y: number; width: number; height: number },
  event: PointerEvent,
  reach = 0
) =>
  event.clientX >= x - reach &&
  event.clientX <= x + width + reach &&
  event.clientY >= y - reach &&
  event.clientY <= y + height + reach

export { fingerEvent, isWithin, plainBox, useDrag, withHandlers }
