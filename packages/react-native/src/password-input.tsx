import {
  passwordInput,
  type PasswordInputOptions,
  type PasswordInputState,
} from "@ui-sdk/core/password-input"
import * as React from "react"
import {
  controlRender,
  useFieldControl,
  useFieldControlId,
} from "./field-context"
import { inputEvent, type Native, useFieldFocus } from "./text-control"
import {
  createParts,
  useHandle,
  usePart,
  type PartProps,
} from "./use-primitive"

const parts = createParts(passwordInput, { root: "view", toggle: "button" })

/**
 * The props of `PasswordInput`.
 * @experimental
 */
type PasswordInputProps = Omit<PasswordInputOptions, "form"> &
  PartProps<"view", PasswordInputState>

/**
 * Holds the field and its toggle.
 * @experimental
 */
function PasswordInput({ name, disabled, ...props }: PasswordInputProps) {
  const field = useFieldControl()
  return (
    <parts.Root
      {...props}
      name={name ?? field?.name}
      disabled={disabled || field?.disabled}
      controlId={useFieldControlId()}
    />
  )
}

/**
 * The text field, which hides what's typed until the password is shown.
 * @experimental
 */
function PasswordInputControl({
  id,
  render,
  onChangeText,
  ...props
}: Native<PasswordInputState>) {
  const field = useFieldControl()
  const { instance, api } = useHandle(passwordInput)
  const read = () => instance.get()
  const text = React.useSyncExternalStore(
    instance.subscribe,
    () => read().value
  )
  const visible = React.useSyncExternalStore(
    instance.subscribe,
    () => read().visible
  )
  const [, putBack] = React.useReducer((count: number) => count + 1, 0)
  const { disabled, readOnly, autoComplete } = read()
  return usePart(
    passwordInput,
    "control",
    { id },
    {
      autoCapitalize: "none",
      autoComplete: autoComplete as Native<PasswordInputState>["autoComplete"],
      autoCorrect: false,
      spellCheck: false,
      ...props,
      ...useFieldFocus(props),
      value: text,
      editable: !disabled && !readOnly,
      secureTextEntry: !visible,
      onChangeText(next: string) {
        onChangeText?.(next)
        const isChanged = api.setValue(next, {
          reason: "input-change",
          event: inputEvent(),
        })
        if (!isChanged) {
          putBack()
        }
      },
      render: controlRender(field, "input", render),
    },
    "input"
  )
}

/**
 * Shows and hides the password. Name it by what it does, like "Show password": screen readers say whether
 * it's on.
 * @experimental
 */
const PasswordInputToggle = parts.Toggle

export { createPasswordInputController } from "@ui-sdk/core/password-input"
export type {
  InputValueChangeReason,
  PasswordInputController,
  PasswordInputOptions,
  PasswordInputPrimitive,
  PasswordInputState,
  PasswordInputVisibleChangeReason,
} from "@ui-sdk/core/password-input"

export {
  PasswordInput,
  PasswordInputControl,
  type PasswordInputProps,
  PasswordInputToggle,
}
