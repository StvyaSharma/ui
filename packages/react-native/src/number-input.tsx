import {
  numberInput,
  type NumberInputButtonProps,
  type NumberInputButtonState,
  type NumberInputOptions,
  type NumberInputState,
} from "@ui-sdk/core/number-input"
import * as React from "react"
import { Platform, type GestureResponderEvent } from "react-native"
import { useRead } from "./follow"
import {
  controlRender,
  useFieldControl,
  useFieldControlId,
} from "./field-context"
import { pressEvent } from "./press-event"
import { prevented } from "./render-element"
import { inputEvent, type Native, useFieldFocus } from "./text-control"
import {
  createParts,
  useHandle,
  usePart,
  type PartProps,
} from "./use-primitive"

const parts = createParts(numberInput, { root: "view", group: "view" })

/**
 * The props of `NumberInput`.
 * @experimental
 */
type NumberInputProps = Omit<NumberInputOptions, "form" | "wheel"> &
  PartProps<"view", NumberInputState>

/**
 * A number to type or step. It shows formatted for `locale` and `format`, and stays between `min` and `max`.
 * @experimental
 */
function NumberInput({ name, disabled, ...props }: NumberInputProps) {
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
 * Holds the field and its buttons.
 * @experimental
 */
const NumberInputGroup = parts.Group

/**
 * The text field, which shows the formatted number and takes typing. What's typed is kept to the bounds and
 * the step when it loses focus. A screen reader steps the number by swiping up and down.
 * @experimental
 */
function NumberInputControl({
  render,
  onChangeText,
  onSubmitEditing,
  onAccessibilityAction,
  ...props
}: Native<NumberInputState>) {
  const field = useFieldControl()
  const { instance, api } = useHandle(numberInput)
  const { commitText, type } = api.internal
  const focus = useFieldFocus(props)
  const text = useRead(instance, (state) => state.text)
  const editable = useRead(
    instance,
    (state) => !state.disabled && !state.readOnly
  )
  const signed = useRead(instance, (state) => state.min < 0)
  return usePart(
    numberInput,
    "control",
    {},
    {
      autoCorrect: false,
      keyboardType: signed ? signedPad : "decimal-pad",
      accessibilityActions: [{ name: "increment" }, { name: "decrement" }],
      ...props,
      ...focus,
      value: text,
      editable,
      onAccessibilityAction(event) {
        onAccessibilityAction?.(event)
        const { actionName } = event.nativeEvent
        if (actionName === "increment" || actionName === "decrement") {
          step(api, actionName === "increment" ? 1 : -1)
        }
      },
      onBlur(event) {
        focus.onBlur?.(event)
        commitText()
      },
      onChangeText(next) {
        onChangeText?.(next)
        type(next, inputEvent())
      },
      onSubmitEditing(event) {
        onSubmitEditing?.(event)
        commitText()
      },
      render: controlRender(field, "input", render),
    },
    "input"
  )
}

// iOS has no minus on its number pads, and Android doesn't know the keyboard that does.
const signedPad = Platform.OS === "ios" ? "numbers-and-punctuation" : "numeric"

type Api = ReturnType<typeof useHandle<typeof numberInput>>["api"]

function step(api: Api, direction: 1 | -1, native?: GestureResponderEvent) {
  // Core's step for a press that carries no pointer, which has no clicks to count.
  const event = Object.assign(Object.create(pressEvent(native)), { detail: 0 })
  api.internal.clickButton(event, direction)
}

function useStepButton(
  slot: "increment" | "decrement",
  { disabled, onPress, onLongPress, onPressOut, ...props }: ButtonProps
) {
  const { api } = useHandle(numberInput)
  const direction = slot === "increment" ? 1 : -1
  const repeating = React.useRef<ReturnType<typeof setInterval>>(undefined)
  const stop = () => clearInterval(repeating.current)
  React.useEffect(() => stop, [])
  return usePart(
    numberInput,
    slot,
    { disabled },
    {
      ...props,
      onPress(event) {
        onPress?.(event)
        if (!prevented(event)) {
          step(api, direction, event)
        }
      },
      onLongPress(event) {
        onLongPress?.(event)
        if (prevented(event)) {
          return
        }
        step(api, direction, event)
        repeating.current = setInterval(() => step(api, direction, event), 60)
      },
      onPressOut(event) {
        onPressOut?.(event)
        stop()
      },
    },
    "button"
  )
}

type ButtonProps = PartProps<"button", NumberInputButtonState> &
  NumberInputButtonProps

/**
 * Steps up once, then repeats while held.
 * @experimental
 */
function NumberInputIncrement(props: ButtonProps) {
  return useStepButton("increment", props)
}

/**
 * Steps down once, then repeats while held.
 * @experimental
 */
function NumberInputDecrement(props: ButtonProps) {
  return useStepButton("decrement", props)
}

export { createNumberInputController } from "@ui-sdk/core/number-input"
export type {
  NumberInputApi,
  NumberInputButtonProps,
  NumberInputButtonState,
  NumberInputChangeOptions,
  NumberInputController,
  NumberInputOptions,
  NumberInputPrimitive,
  NumberInputState,
  NumberInputValueChangeReason,
} from "@ui-sdk/core/number-input"

export {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  type NumberInputProps,
}
