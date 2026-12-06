import {
  TogglePart,
  ToggleIndicatorPart,
  type ToggleProps,
} from "./toggle-parts"

/** A checkbox announced with checked, unchecked, or mixed state. @experimental */
function Checkbox(props: ToggleProps) {
  return <TogglePart {...props} role="checkbox" />
}

/** Decorative content shown while checked or mixed. @experimental */
const CheckboxIndicator = ToggleIndicatorPart

export { Checkbox, CheckboxIndicator }
export type { ToggleProps as CheckboxProps, CheckedState } from "./toggle-parts"
