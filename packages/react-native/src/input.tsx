import { TextInput, type TextInputProps } from "react-native"
import type * as React from "react"
import type { InteractionDetails } from "@ui-sdk/core/native"
import { useInteraction } from "./primitive"

/** A native text field retaining platform editing and screen reader behavior. @experimental */
function Input({
  value,
  defaultValue,
  onValueChange,
  onChangeText,
  disabled,
  readOnly,
  editable,
  ...props
}: TextInputProps & {
  /** Receives the native text input for focus and selection. */
  ref?: React.Ref<TextInput>
  /** Runs before an edit commits and can cancel it. */
  onValueChange?: (value: string, details: InteractionDetails) => void
  /** Prevents editing and announces disabled state. */
  disabled?: boolean
}) {
  const interaction = useInteraction(
    {
      value,
      defaultValue,
      onValueChange,
      disabled,
      readOnly: readOnly || editable === false,
    },
    ""
  )
  return (
    <TextInput
      {...props}
      value={interaction.value}
      editable={!disabled && !readOnly && editable !== false}
      accessibilityState={{ ...props.accessibilityState, disabled: !!disabled }}
      onChangeText={(text) => {
        if (interaction.change(text, { reason: "input" })) {
          onChangeText?.(text)
        }
      }}
    />
  )
}

/** A multiline native text field with the same value contract as Input. @experimental */
function Textarea(props: Parameters<typeof Input>[0]) {
  return <Input {...props} multiline />
}

export { Input, Textarea }
