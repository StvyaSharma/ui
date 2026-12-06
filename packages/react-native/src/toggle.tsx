import { TogglePart, type ToggleProps } from "./toggle-parts"

/** A pressable toggle exposing its selected state to assistive technology. @experimental */
function Toggle(
  props: Omit<ToggleProps, "checked" | "defaultChecked" | "onCheckedChange"> & {
    /** Controls the pressed state. */
    pressed?: boolean
    /** The initial uncontrolled pressed state. */
    defaultPressed?: boolean
    /** Runs before the pressed state changes. */
    onPressedChange?: (
      pressed: boolean,
      details: import("@ui-sdk/core/native").InteractionDetails
    ) => void
  }
) {
  const { pressed, defaultPressed, onPressedChange, ...rest } = props
  return (
    <TogglePart
      {...rest}
      role="button"
      checked={pressed}
      defaultChecked={defaultPressed}
      onCheckedChange={(checked, details) =>
        onPressedChange?.(checked === true, details)
      }
    />
  )
}

export { Toggle }
