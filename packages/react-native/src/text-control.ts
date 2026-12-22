import * as React from "react"
import type { TextInputProps } from "react-native"
import { FieldContext } from "./field-context"
import type { PartProps } from "./use-primitive"

// Props a text input takes that the part replaces.
type Native<State> = Omit<
  PartProps<"input", State>,
  "value" | "defaultValue" | "readOnly" | "editable"
>

/** Text the user typed, as the event core's changes read. */
function inputEvent(nativeEvent?: unknown) {
  return {
    type: "touchend",
    isTrusted: true,
    nativeEvent: nativeEvent ?? {},
    defaultPrevented: false,
    preventDefault() {},
    stopPropagation() {},
  } as unknown as Event
}

/** Tells the field around a text input that it has focus. */
function useFieldFocus({
  onFocus,
  onBlur,
}: Pick<TextInputProps, "onFocus" | "onBlur">) {
  const field = React.useContext(FieldContext)
  return {
    onFocus: ((event) => {
      onFocus?.(event)
      field?.api.internal.wire({ focused: true })
    }) as TextInputProps["onFocus"],
    onBlur: ((event) => {
      onBlur?.(event)
      field?.api.internal.wire({ focused: false })
    }) as TextInputProps["onBlur"],
  }
}

export { inputEvent, type Native, useFieldFocus }
