import type { InputState } from "@ui-sdk/core/input"
import { Input, type InputProps } from "./input"

/**
 * A text field of several lines. It grows with its text between the
 * `minHeight` and `maxHeight` of its style.
 * @experimental
 */
function Textarea(props: InputProps) {
  return <Input multiline textAlignVertical="top" {...props} />
}

export { createInputController as createTextareaController } from "@ui-sdk/core/input"
export type {
  InputController as TextareaController,
  InputValueChangeReason as TextareaValueChangeReason,
} from "@ui-sdk/core/input"

export {
  Textarea,
  type InputProps as TextareaProps,
  type InputState as TextareaState,
}
