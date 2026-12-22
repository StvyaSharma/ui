import {
  input as inputPrimitive,
  type InputOptions,
  type InputState,
} from "@ui-sdk/core/input"
import * as React from "react"
import { controlRender, useFieldControl } from "./field-context"
import { inputEvent, type Native, useFieldFocus } from "./text-control"
import { usePart, usePrimitive } from "./use-primitive"

/**
 * The props `Input` takes.
 * @experimental
 */
type InputProps = InputOptions &
  Native<InputState> & {
    /** Disables the field. */
    disabled?: boolean
    /** Makes the field read-only. */
    readOnly?: boolean
    /** Makes the field required. */
    required?: boolean
  }

/**
 * A text field. For one that grows with its text, use `Textarea`.
 * @experimental
 */
function Input({
  value,
  defaultValue,
  onValueChange,
  controller,
  debug,
  disabled,
  readOnly,
  required,
  render,
  onChangeText,
  ...props
}: InputProps) {
  const field = useFieldControl()
  const input = usePrimitive(inputPrimitive, {
    value,
    defaultValue,
    onValueChange,
    controller,
    debug,
  })
  const text = React.useSyncExternalStore(input.instance.subscribe, () =>
    input.api.getValue()
  )
  const [, putBack] = React.useReducer((count: number) => count + 1, 0)
  const isDisabled = disabled || field?.disabled
  return usePart(
    input,
    "root",
    { disabled: isDisabled, readOnly, required },
    {
      ...props,
      ...useFieldFocus(props),
      value: value ?? text,
      editable: !isDisabled && !readOnly,
      "aria-disabled": isDisabled || undefined,
      onChangeText: (next: string) => {
        onChangeText?.(next)
        const changed = input.api.setValue(next, {
          reason: "input-change",
          event: inputEvent(),
        })
        if (!changed) {
          putBack()
        }
      },
      render: controlRender(field, "input", render),
    },
    "input"
  )
}

export { createInputController } from "@ui-sdk/core/input"
export type {
  InputController,
  InputOptions,
  InputPrimitive,
  InputState,
  InputValueChangeReason,
} from "@ui-sdk/core/input"

export { Input, type InputProps }
