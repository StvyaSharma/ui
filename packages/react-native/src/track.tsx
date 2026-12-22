// What sliders share: a thumb placed on its track, and the actions a screen
// reader moves it with.
import type * as React from "react"
import {
  I18nManager,
  type AccessibilityActionEvent,
  type ViewProps,
  type ViewStyle,
} from "react-native"

/** Centers a thumb on its value, or keeps it inside the track's ends with `edge`. */
function thumbPlace(percent: number, { vertical = false, edge = false } = {}) {
  const at = `${percent || 0}%` as const
  const back = edge ? percent || 0 : 50
  // A transform doesn't turn around in right to left, as `start` does.
  const x = I18nManager.isRTL ? back : -back
  return (
    vertical
      ? {
          position: "absolute",
          bottom: at,
          start: "50%",
          transform: [
            { translateX: I18nManager.isRTL ? "50%" : "-50%" },
            { translateY: `${back}%` },
          ],
        }
      : {
          position: "absolute",
          start: at,
          top: "50%",
          transform: [{ translateX: `${x}%` }, { translateY: "-50%" }],
        }
  ) as ViewStyle
}

const stepActions = [{ name: "increment" }, { name: "decrement" }]

/** Steps with a screen reader's swipe up and down. */
const stepWith =
  (
    step: (direction: 1 | -1) => void,
    own?: ViewProps["onAccessibilityAction"]
  ) =>
  (event: AccessibilityActionEvent) => {
    own?.(event)
    const { actionName } = event.nativeEvent
    if (actionName === "increment" || actionName === "decrement") {
      step(actionName === "increment" ? 1 : -1)
    }
  }

/** A part's style with what it needs under it. */
function under<State>(
  base: ViewStyle | ((state: State) => ViewStyle),
  style: ViewProps["style"] | ((state: State) => ViewProps["style"]) | undefined
) {
  return (state: State) => [
    typeof base === "function" ? base(state) : base,
    typeof style === "function" ? style(state) : style,
  ]
}

/** Content, then what the part adds after it. */
function withAfter<State>(
  children: React.ReactNode | ((state: State) => React.ReactNode),
  after: React.ReactNode | ((state: State) => React.ReactNode)
) {
  return (state: State) => (
    <>
      {typeof children === "function" ? children(state) : children}
      {typeof after === "function" ? after(state) : after}
    </>
  )
}

export { stepActions, stepWith, thumbPlace, under, withAfter }
