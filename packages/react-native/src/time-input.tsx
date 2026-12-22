import { timeInput, type TimeInputOptions } from "@ui-sdk/core/time-input"
import { useFieldControl } from "./field-context"
import {
  useSegmentedRoot,
  useSegment,
  type RootProps,
  type Segmented,
  type SegmentProps,
} from "./segmented-input"
import { usePrimitive } from "./use-primitive"

const primitive = timeInput as unknown as Segmented

/**
 * The props of `TimeInput`.
 * @experimental
 */
type TimeInputProps = Omit<TimeInputOptions, "form"> & RootProps

/**
 * The root: a group of segments, hours and minutes, with seconds and AM/PM
 * when shown. Without children it
 * renders every segment; its children can be a function of its state that
 * renders `state.segments`.
 * @experimental
 */
function TimeInput({
  value,
  defaultValue,
  onValueChange,
  granularity,
  hourCycle,
  min,
  max,
  locale,
  disabled,
  readOnly,
  required,
  name,
  controller,
  debug,
  ...props
}: TimeInputProps) {
  const field = useFieldControl()
  const instance = usePrimitive(timeInput, {
    value,
    defaultValue,
    onValueChange,
    granularity,
    hourCycle,
    min,
    max,
    locale,
    disabled: disabled || field?.disabled,
    readOnly,
    required,
    name: name ?? field?.name,
    controller,
    debug,
  })
  return useSegmentedRoot(instance as never, field, props, TimeInputSegment)
}

/**
 * A segment, like the hour: a text field that digits fill, named by its unit. A
 * screen reader steps it by swiping up and down. The text between segments renders as a `Text`.
 * @experimental
 */
function TimeInputSegment(props: SegmentProps) {
  return useSegment(primitive, props)
}

export { createTimeInputController } from "@ui-sdk/core/time-input"
export type {
  HourCycle,
  TimeInputApi,
  TimeInputChangeOptions,
  TimeInputController,
  TimeInputGranularity,
  TimeInputOptions,
  TimeInputPrimitive,
  TimeInputSegmentData,
  TimeInputSegmentProps,
  TimeInputSegmentState,
  TimeInputSegmentType,
  TimeInputState,
  TimeInputValueChangeReason,
} from "@ui-sdk/core/time-input"

export { TimeInput, type TimeInputProps, TimeInputSegment }
