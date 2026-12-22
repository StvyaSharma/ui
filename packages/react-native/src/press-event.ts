import type { GestureResponderEvent } from "react-native"

/**
 * A press as the event core's handlers read, typed as a touch so change
 * details say `source: "touch"`. A handler's `details.event` is this object,
 * with React Native's own event as `nativeEvent`.
 */
function pressEvent(native?: GestureResponderEvent) {
  let isPrevented = false
  const { pageX = 0, pageY = 0 } = native?.nativeEvent ?? {}
  return {
    type: "touchend",
    isTrusted: true,
    detail: 1,
    button: 0,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    clientX: pageX,
    clientY: pageY,
    target: native?.currentTarget ?? null,
    currentTarget: native?.currentTarget ?? null,
    nativeEvent: native ?? {},
    get defaultPrevented() {
      return isPrevented
    },
    preventDefault() {
      isPrevented = true
    },
    stopPropagation() {},
  } as unknown as Event
}

/** The keyboard's return key, as the event core's key handlers read. */
const enterEvent = () =>
  Object.defineProperties(pressEvent(), {
    type: { value: "keydown" },
    key: { value: "Enter" },
  })

export { enterEvent, pressEvent }
