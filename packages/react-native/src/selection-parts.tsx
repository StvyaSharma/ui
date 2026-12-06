import type {
  NativeViewProps as ViewProps,
  NativePressableProps as PressableProps,
} from "./native-props"
import { pressHandler } from "./events"
import * as React from "react"
import { Pressable, View } from "react-native"
import type { InteractionOptions } from "@ui-sdk/core/native"
import { useInteraction } from "./primitive"

const SelectionContext = React.createContext<{
  value: string | null
  disabled: boolean
  select: (value: string, event: unknown) => void
} | null>(null)

function useSelection() {
  const context = React.useContext(SelectionContext)
  if (!context) {
    throw new Error("Selection parts must be inside their root.")
  }
  return context
}

function SelectionRoot({
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  readOnly = false,
  ...props
}: ViewProps & InteractionOptions<string | null>) {
  const interaction = useInteraction(
    { value, defaultValue, onValueChange, disabled, readOnly },
    null
  )
  return (
    <SelectionContext
      value={{
        value: interaction.value,
        disabled,
        select: (next, event) => {
          interaction.change(next, { reason: "press", event })
        },
      }}
    >
      <View {...props} accessible={false} />
    </SelectionContext>
  )
}

function SelectionItem({
  value,
  role,
  disabled,
  onPress,
  ...props
}: PressableProps & {
  value: string
  role: "tab" | "radio"
}) {
  const context = useSelection()
  const selected = context.value === value
  return (
    <Pressable
      {...props}
      accessible
      accessibilityRole={role}
      accessibilityState={{
        disabled: context.disabled || !!disabled,
        ...(role === "radio" ? { checked: selected } : { selected }),
      }}
      disabled={context.disabled || disabled}
      onPress={pressHandler(onPress, (event) => context.select(value, event))}
    />
  )
}

export { SelectionRoot, SelectionItem, useSelection }
