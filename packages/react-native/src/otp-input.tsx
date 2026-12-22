import {
  otpInput,
  type OTPInputOptions,
  type OTPInputSlotProps,
  type OTPInputSlotState,
  type OTPInputState,
} from "@ui-sdk/core/otp-input"
import * as React from "react"
import { StyleSheet } from "react-native"
import { useRead } from "./follow"
import { controlRender, useFieldControl } from "./field-context"
import { inputEvent, type Native, useFieldFocus } from "./text-control"
import {
  createParts,
  useHandle,
  usePart,
  type PartProps,
} from "./use-primitive"

const parts = createParts(otpInput, {
  root: "view",
  group: "view",
  separator: "view",
})

// Props that belong to the input, which is what takes focus and is named.
type InputProps = Pick<
  Native<OTPInputState>,
  | "accessibilityHint"
  | "aria-label"
  | "aria-labelledby"
  | "autoFocus"
  | "id"
  | "onBlur"
  | "onFocus"
  | "onSubmitEditing"
  | "returnKeyType"
> & {
  /** Gets the text field, like to focus it. */
  inputRef?: Native<OTPInputState>["ref"]
}

/**
 * The props of `OTPInput`.
 * @experimental
 */
type OTPInputProps = Omit<OTPInputOptions, "form" | "textAlign"> &
  InputProps &
  Omit<PartProps<"view", OTPInputState>, keyof InputProps>

// The one real input, invisible over the slots.
function Control({ inputRef, ...props }: InputProps) {
  const field = useFieldControl()
  const { instance, api } = useHandle(otpInput)
  const { store, enter, showCaret } = api.internal
  const { onFocus, onBlur } = useFieldFocus(props)
  const [, putBack] = React.useReducer((count: number) => count + 1, 0)
  const {
    value: text,
    autoComplete,
    disabled,
    inputMode,
    maxLength,
    pattern,
    readOnly,
  } = useRead(instance, (state) => state)
  // The caret stays after the last character: the text is too small to aim a touch into.
  React.useLayoutEffect(showCaret, [text, maxLength])
  return usePart(
    otpInput,
    "control",
    {},
    {
      autoCapitalize: "none",
      autoComplete: autoComplete as Native<OTPInputState>["autoComplete"],
      autoCorrect: false,
      caretHidden: true,
      spellCheck: false,
      ...props,
      ref: inputRef,
      value: text,
      editable: !disabled && !readOnly,
      inputMode: inputMode ?? (pattern === "digits" ? "numeric" : "text"),
      style: styles.input,
      onFocus(event) {
        onFocus?.(event)
        store.set({ focused: true })
        showCaret()
      },
      onBlur(event) {
        onBlur?.(event)
        store.set({ focused: false })
      },
      onChangeText(next) {
        enter(next, inputEvent())
        if (store.get().value !== next) {
          putBack()
        }
      },
      render: controlRender(field, "input"),
    },
    "input"
  )
}

/**
 * A code of a set length, like one from a text message, with a slot for each character. One invisible text
 * field over the slots takes the typing, pastes and the code the keyboard suggests.
 * @experimental
 */
function OTPInput({
  disabled,
  name,
  id,
  autoFocus,
  inputRef,
  onFocus,
  onBlur,
  onSubmitEditing,
  returnKeyType,
  accessibilityHint,
  accessibilityLabel,
  "aria-label": label = accessibilityLabel,
  "aria-labelledby": labelledBy,
  children,
  ...props
}: OTPInputProps) {
  const field = useFieldControl()
  const control = (
    <Control
      id={id}
      autoFocus={autoFocus}
      inputRef={inputRef}
      onFocus={onFocus}
      onBlur={onBlur}
      onSubmitEditing={onSubmitEditing}
      returnKeyType={returnKeyType}
      accessibilityHint={accessibilityHint}
      aria-label={label}
      aria-labelledby={labelledBy}
    />
  )
  return (
    <parts.Root
      {...props}
      disabled={disabled || field?.disabled}
      name={name ?? field?.name}
    >
      {(state: OTPInputState) => (
        <>
          {typeof children === "function" ? children(state) : children}
          {control}
        </>
      )}
    </parts.Root>
  )
}

/**
 * Lays out a run of slots.
 * @experimental
 */
const OTPInputGroup = parts.Group

const char = (state: OTPInputSlotState) => state.char

/**
 * One character of the code. Without children, it shows the character.
 * @experimental
 */
function OTPInputSlot({
  index,
  children = char,
  ...props
}: OTPInputSlotProps & PartProps<"view", OTPInputSlotState>) {
  // Slots are told apart by their index.
  return usePart(
    otpInput,
    "slot",
    { index, id: String(index) },
    { ...props, children }
  )
}

/**
 * Drawn between groups, like a dash.
 * @experimental
 */
const OTPInputSeparator = parts.Separator

const styles = StyleSheet.create({
  input: {
    ...StyleSheet.absoluteFill,
    color: "transparent",
    fontSize: 1,
    padding: 0,
  },
})

export { createOTPInputController } from "@ui-sdk/core/otp-input"
export type {
  OTPInputApi,
  OTPInputChangeOptions,
  OTPInputController,
  OTPInputOptions,
  OTPInputPattern,
  OtpInputPrimitive,
  OTPInputSlotData,
  OTPInputSlotProps,
  OTPInputSlotState,
  OTPInputState,
  OTPInputValueChangeReason,
} from "@ui-sdk/core/otp-input"

export {
  OTPInput,
  OTPInputGroup,
  type OTPInputProps,
  OTPInputSeparator,
  OTPInputSlot,
}
