// Lets core's drags follow a finger, through React Native's responder system.
import type { BindDragOptions, NativePress } from "@ui-sdk/core/renderer/native"
import * as React from "react"
import type {
  GestureResponderEvent,
  GestureResponderHandlers,
} from "react-native"
import type { HostElement } from "./element-props"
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

/**
 * The handlers that hand a press to core's drag, like `onPointerDown` on the web, and then its moves and its
 * end. `ref` goes to the element the drag is measured against.
 */
function useDrag(
  press: (event: NativePress, el: HTMLElement) => void,
  disabled = false
) {
  const ref = React.useRef<HostElement>(null)
  const latest = React.useRef({ press, disabled })
  React.useLayoutEffect(() => {
    latest.current = { press, disabled }
  })
  const [handlers] = React.useState(() => {
    let follow: Follow | undefined
    let finger: unknown
    const moveTo = (event: PointerEvent) => {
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
    }
    const finish = (native: GestureResponderEvent, canceled: boolean) => {
      const ended = follow
      follow = undefined
      // The last finger up can be another one, so it ends where its own was.
      ended?.onEnd(
        pointerEvent(native, {
          pageX: ended.x,
          pageY: ended.y,
          identifier: Number(finger),
        }),
        canceled
      )
    }
    return {
      // A disabled one leaves the finger to the ScrollView around it.
      onStartShouldSetResponder: () => !latest.current.disabled,
      onResponderTerminationRequest: () => false,
      onResponderGrant(native: GestureResponderEvent) {
        finger = native.nativeEvent.identifier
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
        if (ref.current) {
          latest.current.press(event, ref.current as unknown as HTMLElement)
        }
        // On Android, keeps a ScrollView around it from taking the finger.
        return true
      },
      onResponderMove(native: GestureResponderEvent) {
        const { nativeEvent } = native
        const touch =
          nativeEvent.identifier === finger
            ? nativeEvent
            : nativeEvent.changedTouches?.find(
                ({ identifier }) => identifier === finger
              )
        if (touch) {
          moveTo(pointerEvent(native, touch))
        }
      },
      onResponderRelease: (native: GestureResponderEvent) =>
        finish(native, false),
      onResponderTerminate: (native: GestureResponderEvent) =>
        finish(native, true),
    }
  })
  return {
    ref,
    /** Props with the drag's handlers. */
    on: <Props extends object>(props: Props) => withHandlers(props, handlers),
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

export { isWithin, pointerEvent, useDrag, withHandlers }
