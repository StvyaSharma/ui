import { dateInput, type DateInputOptions } from "@ui-sdk/core/date-input"
import { useFieldControl } from "./field-context"
import {
  useSegmentedRoot,
  useSegment,
  type RootProps,
  type SegmentProps,
} from "./segmented-input"
import { usePrimitive } from "./use-primitive"

/**
 * The props of `DateInput`.
 * @experimental
 */
type DateInputProps = Omit<DateInputOptions, "form"> & RootProps

/**
 * The root: a group of segments the locale orders, like month, day and year to type a date in. Without children it renders
 * every segment; its children can be a function of its state that renders
 * `state.segments`.
 * @experimental
 */
function DateInput({
  value,
  defaultValue,
  onValueChange,
  granularity,
  hourCycle,
  min,
  max,
  unavailable,
  locale,
  disabled,
  readOnly,
  required,
  name,
  controller,
  debug,
  ...props
}: DateInputProps) {
  const field = useFieldControl()
  const instance = usePrimitive(dateInput, {
    value,
    defaultValue,
    onValueChange,
    granularity,
    hourCycle,
    min,
    max,
    unavailable,
    locale,
    disabled: disabled || field?.disabled,
    readOnly,
    required,
    name: name ?? field?.name,
    controller,
    debug,
  })
  return useSegmentedRoot(instance, field, props, DateInputSegment)
}

/**
 * A segment, like the month: a text field that digits fill, named by its unit. A
 * screen reader steps it by swiping up and down. The text between segments renders as a `Text`.
 * @experimental
 */
function DateInputSegment(props: SegmentProps) {
  return useSegment(dateInput, props)
}

export { createDateInputController } from "@ui-sdk/core/date-input"
export type {
  DateInputApi,
  DateInputChangeOptions,
  DateInputController,
  DateInputGranularity,
  DateInputOptions,
  DateInputPrimitive,
  DateInputSegmentData,
  DateInputSegmentProps,
  DateInputSegmentState,
  DateInputSegmentType,
  DateInputState,
  DateInputValueChangeReason,
  DateMatcher,
  DateMatchers,
  HourCycle,
} from "@ui-sdk/core/date-input"

export { DateInput, type DateInputProps, DateInputSegment }
