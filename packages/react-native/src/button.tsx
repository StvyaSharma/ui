import {
  button as buttonPrimitive,
  type ButtonActionDetails,
  type ButtonOptions,
  type ButtonState,
} from "@ui-sdk/core/button"
import type { GestureResponderEvent } from "react-native"
import { usePart, usePrimitive, type PartProps } from "./use-primitive"

/**
 * The props `Button` takes.
 * @experimental
 */
type ButtonProps = Omit<
  PartProps<"button", ButtonState>,
  "disabled" | "onPress"
> &
  Pick<ButtonOptions, "disabled" | "pendingAnnouncement" | "debug"> & {
    /**
     * Runs when the button is pressed. Return a Promise to make the button
     * pending until it settles: it's announced as busy and ignores presses
     * meanwhile. `details.source` says how it was pressed.
     */
    onPress?: (
      event: GestureResponderEvent,
      details: ButtonActionDetails
    ) => unknown
  }

/**
 * A button that can wait for a Promise its `onPress` returns.
 * @experimental
 */
function Button({
  disabled,
  pendingAnnouncement,
  debug,
  onPress,
  ...props
}: ButtonProps) {
  const button = usePrimitive(buttonPrimitive, {
    disabled,
    pendingAnnouncement,
    debug,
    action: (event, details) =>
      onPress?.(
        (event as unknown as { nativeEvent: GestureResponderEvent })
          .nativeEvent,
        details
      ),
  })
  return usePart(button, "root", {}, props, "button")
}

export type {
  ButtonActionDetails,
  ButtonApi,
  ButtonOptions,
  ButtonPrimitive,
  ButtonState,
} from "@ui-sdk/core/button"

export { Button, type ButtonProps }
