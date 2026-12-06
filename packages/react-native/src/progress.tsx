import type { NativeViewProps as ViewProps } from "./native-props"
import { View } from "react-native"

/** A progress indicator exposing numeric or indeterminate state. @experimental */
function Progress({
  value,
  min = 0,
  max = 100,
  accessibilityValue,
  ...props
}: ViewProps & {
  /** Omit the value for indeterminate progress. */
  value?: number
  /** The beginning of the range. */
  min?: number
  /** The end of the range. */
  max?: number
}) {
  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    max < min ||
    (value !== undefined && !Number.isFinite(value))
  ) {
    throw new RangeError("Progress requires finite values and min <= max.")
  }
  return (
    <View
      {...props}
      accessible
      accessibilityRole="progressbar"
      accessibilityState={{ busy: value === undefined }}
      accessibilityValue={{
        ...accessibilityValue,
        min,
        max,
        now:
          value === undefined ? undefined : Math.max(min, Math.min(max, value)),
      }}
    />
  )
}

export { Progress }
