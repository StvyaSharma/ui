import type { NativePressableProps as PressableProps } from "./native-props"
import { pressHandler } from "./events"
import * as React from "react"
import { Pressable, View, type ViewProps } from "react-native"
import type { InteractionDetails } from "@ui-sdk/core/native"
import { useInteraction } from "./primitive"

/** A mixed checkbox becomes checked when activated. @experimental */
type CheckedState = boolean | "indeterminate"
/** Native pressable props with controlled or uncontrolled checked state. @experimental */
type ToggleProps = Omit<
  PressableProps,
  "accessibilityRole" | "accessibilityState"
> & {
  /** Controls whether the control is checked. */
  checked?: CheckedState
  /** The initial uncontrolled checked state. */
  defaultChecked?: CheckedState
  /** May cancel a requested change through its details. */
  onCheckedChange?: (checked: CheckedState, details: InteractionDetails) => void
  /** Prevents changes while keeping the control discoverable. */
  readOnly?: boolean
}

const ToggleContext = React.createContext<CheckedState | undefined>(undefined)

function TogglePart({
  role,
  checked,
  defaultChecked,
  onCheckedChange,
  readOnly,
  disabled,
  onPress,
  ...props
}: ToggleProps & { role: "checkbox" | "switch" | "button" }) {
  const interaction = useInteraction(
    {
      value: checked,
      defaultValue: defaultChecked,
      onValueChange: onCheckedChange,
      disabled: !!disabled,
      readOnly,
    },
    false as CheckedState
  )
  return (
    <ToggleContext value={interaction.value}>
      <Pressable
        {...props}
        accessible
        accessibilityRole={role}
        accessibilityState={{
          disabled: !!disabled,
          ...(role === "button"
            ? { selected: interaction.value === true }
            : {
                checked:
                  interaction.value === "indeterminate"
                    ? "mixed"
                    : interaction.value,
              }),
        }}
        disabled={disabled}
        onPress={pressHandler(onPress, (event) =>
          interaction.change(interaction.value !== true, {
            reason: "press",
            event,
          })
        )}
      />
    </ToggleContext>
  )
}

function ToggleIndicatorPart(props: ViewProps & { keepMounted?: boolean }) {
  const checked = React.useContext(ToggleContext)
  if (checked === undefined) {
    throw new Error("An indicator must be inside its control.")
  }
  const { keepMounted, ...viewProps } = props
  if (!checked && !keepMounted) {
    return null
  }
  return (
    <View
      {...viewProps}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  )
}

export { TogglePart, ToggleIndicatorPart, type ToggleProps, type CheckedState }
