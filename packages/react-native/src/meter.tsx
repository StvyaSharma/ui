import { meter, type MeterValueState } from "@ui-sdk/core/meter"
import { createParts, type PartProps } from "./use-primitive"

const parts = createParts(meter, {
  root: "view",
  track: "view",
  indicator: "view",
  label: "text",
  value: "text",
})

/**
 * The root, which is the meter.
 * @experimental
 */
const Meter = parts.Root

/**
 * The rail the indicator fills.
 * @experimental
 */
const MeterTrack = parts.Track

/**
 * The filled part of the track, as wide as the value.
 * @experimental
 */
const MeterIndicator = parts.Indicator

/**
 * Names the meter.
 * @experimental
 */
const MeterLabel = parts.Label

const text = (state: MeterValueState) => state.text

/**
 * The formatted value, like "40%". Children replace it.
 * @experimental
 */
function MeterValue({
  children = text,
  ...props
}: PartProps<"text", MeterValueState>) {
  return <parts.Value {...props}>{children}</parts.Value>
}

export type {
  MeterLabelDetails,
  MeterOptions,
  MeterPrimitive,
  MeterState,
  MeterValueState,
  NumberFormat,
} from "@ui-sdk/core/meter"

export { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue }
