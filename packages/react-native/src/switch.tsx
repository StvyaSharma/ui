import {
  Switch as NativeSwitch,
  type SwitchProps as NativeSwitchProps,
} from "react-native"
import type { InteractionDetails } from "@ui-sdk/core/native"
import { useInteraction } from "./primitive"

/** A platform switch with controlled state and cancellable changes. @experimental */
function Switch({
  checked,
  defaultChecked,
  onCheckedChange,
  readOnly,
  disabled,
  ...props
}: Omit<
  NativeSwitchProps,
  "value" | "onValueChange" | "accessibilityRole" | "accessibilityState"
> & {
  /** Controls the switch's value. */
  checked?: boolean
  /** The initial uncontrolled value. */
  defaultChecked?: boolean
  /** Runs when the platform switch requests a change. */
  onCheckedChange?: (checked: boolean, details: InteractionDetails) => void
  /** Prevents editing without announcing the switch as disabled. */
  readOnly?: boolean
}) {
  const interaction = useInteraction(
    {
      value: checked,
      defaultValue: defaultChecked,
      onValueChange: onCheckedChange,
      disabled,
      readOnly,
    },
    false
  )
  return (
    <NativeSwitch
      {...props}
      accessibilityRole="switch"
      accessibilityState={{ checked: interaction.value, disabled: !!disabled }}
      value={interaction.value}
      disabled={disabled || readOnly}
      onValueChange={(value) => {
        interaction.change(value, { reason: "press" })
      }}
    />
  )
}

export { Switch }
