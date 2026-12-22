// What sliders share: a thumb placed on its track, and the actions a screen
// reader moves it with.
import type * as React from "react"
import type {
  AccessibilityActionEvent,
  ViewProps,
  ViewStyle,
} from "react-native"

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

export { stepActions, stepWith, under, withAfter }
