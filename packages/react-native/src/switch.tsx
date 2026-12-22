import {
  switchPrimitive,
  type SwitchOptions,
  type SwitchState,
} from "@ui-sdk/core/switch"
import {
  controlRender,
  useFieldControl,
  type ButtonControlProps,
} from "./field-context"
import { createParts } from "./use-primitive"

const parts = createParts(switchPrimitive, { root: "button", thumb: "view" })

/**
 * A control that turns a setting on or off.
 * @experimental
 */
function Switch({
  disabled,
  name,
  render,
  ...props
}: SwitchOptions & ButtonControlProps<SwitchState>) {
  const field = useFieldControl()
  return (
    <parts.Root
      {...props}
      disabled={disabled || field?.disabled}
      name={name ?? field?.name}
      render={controlRender(field, "button", render)}
    />
  )
}

/**
 * The thumb that slides along the switch as it turns on or off.
 * @experimental
 */
const SwitchThumb = parts.Thumb

export { createSwitchController } from "@ui-sdk/core/switch"
export type {
  SwitchApi,
  SwitchCheckedChangeReason,
  SwitchController,
  SwitchOptions,
  SwitchPrimitive,
  SwitchState,
  SwitchThumbState,
} from "@ui-sdk/core/switch"

export { Switch, SwitchThumb }
