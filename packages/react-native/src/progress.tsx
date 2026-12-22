import { progress, type ProgressValueState } from "@ui-sdk/core/progress"
import { createParts, type PartProps } from "./use-primitive"

const parts = createParts(progress, {
  root: "view",
  track: "view",
  indicator: "view",
  label: "text",
  value: "text",
})

/**
 * The root, which is the progressbar.
 * @experimental
 */
const Progress = parts.Root

/**
 * The rail the indicator fills.
 * @experimental
 */
const ProgressTrack = parts.Track

/**
 * The filled part of the track, as wide as the value.
 * @experimental
 */
const ProgressIndicator = parts.Indicator

/**
 * Names the progress bar.
 * @experimental
 */
const ProgressLabel = parts.Label

const text = (state: ProgressValueState) => state.text

/**
 * The formatted value, like "40%". Children replace it.
 * @experimental
 */
function ProgressValue({
  children = text,
  ...props
}: PartProps<"text", ProgressValueState>) {
  return <parts.Value {...props}>{children}</parts.Value>
}

export type {
  GaugeLabelDetails,
  NumberFormat,
  ProgressOptions,
  ProgressPrimitive,
  ProgressState,
  ProgressStatus,
  ProgressValueState,
} from "@ui-sdk/core/progress"

export {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
}
