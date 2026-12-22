import {
  datePicker as datePickerPrimitive,
  type DatePickerContentState,
  type DatePickerHintState,
  type DatePickerInputProps,
  type DatePickerInputState,
  type DatePickerOptions,
  type DatePickerPresetState,
  type DatePickerState,
  type DatePickerTriggerState,
  type DatePickerValue,
} from "@ui-sdk/core/date-picker"
import * as React from "react"
import { StyleSheet, View } from "react-native"
import { createContext } from "./contexts"
import {
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
} from "./calendar"
import { CalendarContext, type CalendarHandle } from "./calendar-context"
import { controlRender, FieldContext, useFieldControl } from "./field-context"
import {
  PopupModal,
  useFlag,
  useTrigger,
  type PlacementProps,
  type ReaderFocusProps,
} from "./popup"
import { popupContent, type AnimationProps } from "./popup-parts"
import { mergeRefs } from "./render-element"
import { inputEvent, type Native, useFieldFocus } from "./text-control"
import {
  createParts,
  HandleScope,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(datePickerPrimitive, { clear: "button" })

const DatePickerFieldContext =
  createContext<ReturnType<typeof useFieldControl>>(null)

const useDatePicker = () => useHandle(datePickerPrimitive)

/**
 * The props of `DatePicker`.
 * @experimental
 */
type DatePickerProps = Omit<
  DatePickerOptions,
  "container" | "endName" | "form" | "presentation" | "startName"
> &
  PartProps<"view", DatePickerState>

/**
 * A date, or a range of them, typed in a text field or picked from a calendar in a popup. Without children it
 * renders an input, or two in range mode, and the popup.
 * @experimental
 */
function DatePicker({
  mode,
  value,
  defaultValue,
  onValueChange,
  month,
  defaultMonth,
  onMonthChange,
  open,
  defaultOpen,
  onOpenChange,
  onOpenChangeComplete,
  closeOnSelect,
  dismissible,
  onDismissAttempt,
  min,
  max,
  unavailable,
  disabled,
  readOnly,
  months,
  pageBy,
  locale,
  weekStartsOn,
  weekdayFormat,
  monthFormat,
  fixedWeeks,
  showOutsideDays,
  today,
  timeZone,
  minDays,
  maxDays,
  allowUnavailable,
  name,
  required,
  controller,
  debug,
  children,
  ...props
}: DatePickerProps) {
  const field = useFieldControl()
  const picker = usePrimitive(datePickerPrimitive, {
    mode,
    value,
    defaultValue,
    onValueChange,
    month,
    defaultMonth,
    onMonthChange,
    open,
    defaultOpen,
    onOpenChange,
    onOpenChangeComplete,
    closeOnSelect,
    dismissible,
    onDismissAttempt,
    min,
    max,
    unavailable,
    disabled: disabled || field?.disabled,
    readOnly,
    months,
    pageBy,
    locale,
    weekStartsOn,
    weekdayFormat,
    monthFormat,
    fixedWeeks,
    showOutsideDays,
    today,
    timeZone,
    minDays,
    maxDays,
    allowUnavailable,
    name: name ?? field?.name,
    required,
    controller,
    debug,
  })
  const { readToday } = picker.api.internal
  React.useLayoutEffect(readToday, [today, timeZone])
  const content = (state: DatePickerState) =>
    children === undefined ? (
      <>
        <DatePickerInput />
        {state.mode === "range" && <DatePickerInput end />}
        <DatePickerContent />
      </>
    ) : typeof children === "function" ? (
      children(state)
    ) : (
      children
    )
  return (
    <DatePickerFieldContext.Provider value={field}>
      <HandleScope handle={picker}>
        <CalendarContext.Provider value={picker as unknown as CalendarHandle}>
          {usePart(picker, "root", {}, { ...props, children: content })}
        </CalendarContext.Provider>
      </HandleScope>
    </DatePickerFieldContext.Provider>
  )
}

/**
 * A text field that reads a date typed in the device's language once it loses focus. `end` makes it a range's
 * end.
 * @experimental
 */
function DatePickerInput({
  end,
  render,
  onChangeText,
  onSubmitEditing,
  ...props
}: Native<DatePickerInputState> & DatePickerInputProps) {
  const picker = useDatePicker()
  const { instance, api } = picker
  const { commit, setText } = api.internal
  const root = React.useContext(DatePickerFieldContext)
  const focus = useFieldFocus(props)
  const index = end ? 1 : 0
  const part = { end, id: end ? "end" : "start" } as DatePickerInputProps
  const text = React.useSyncExternalStore(instance.subscribe, () =>
    api.internal.textOf(index)
  )
  return usePart(
    picker,
    "input",
    part,
    {
      autoCorrect: false,
      spellCheck: false,
      ...props,
      value: text,
      onFocus: focus.onFocus,
      onBlur(event) {
        focus.onBlur?.(event)
        commit(index, inputEvent())
      },
      onChangeText(next) {
        onChangeText?.(next)
        setText(index, next)
      },
      onSubmitEditing(event) {
        onSubmitEditing?.(event)
        commit(index, inputEvent())
      },
      // Field names the first input.
      render: controlRender(end ? null : root, "input", render),
    },
    "input"
  )
}

/**
 * Opens the calendar. Named "Choose date" and the date chosen; pass `aria-label` in another language.
 * @experimental
 */
function DatePickerTrigger({
  onPress,
  ref,
  ...props
}: PartProps<"button", DatePickerTriggerState>) {
  const picker = useDatePicker()
  const trigger = useTrigger(picker, onPress)
  return usePart(
    picker,
    "trigger",
    {},
    {
      ...props,
      ref: ref ? mergeRefs(ref, trigger.ref) : trigger.ref,
      onPress: trigger.onPress,
    },
    "button"
  )
}

/**
 * The popup, positioned against the trigger. Without children it renders Previous, the heading, Next and a grid
 * for each month; every Calendar part works inside it.
 * @experimental
 */
function DatePickerContent({
  side,
  align = "start",
  sideOffset,
  alignOffset,
  collisionPadding,
  arrowPadding,
  anchor,
  initialFocus,
  finalFocus,
  animation,
  children,
  ...props
}: PartProps<"view", DatePickerContentState> &
  PlacementProps &
  ReaderFocusProps &
  AnimationProps) {
  const picker = useDatePicker()
  const content = React.useRef(null)
  const element = usePart(
    picker,
    "content",
    {},
    popupContent(
      {
        ...props,
        children: children ?? (
          <>
            <View style={styles.header}>
              <CalendarPrevious />
              <CalendarHeading />
              <CalendarNext />
            </View>
            {Array.from({ length: picker.state.months }, (_, at) => (
              <CalendarGrid key={at} offset={at} />
            ))}
          </>
        ),
      },
      content
    )
  )
  // A field around the date picker doesn't reach into its popup: an input there is its own.
  return (
    <FieldContext.Provider value={null}>
      <PopupModal
        handle={picker}
        element={element}
        content={content}
        onDismiss={(reason, event) =>
          picker.api.internal.hide({ reason, event })
        }
        animation={animation}
        initialFocus={initialFocus}
        finalFocus={finalFocus}
        placement={{
          side,
          align,
          sideOffset,
          alignOffset,
          collisionPadding,
          arrowPadding,
          anchor,
        }}
      />
    </FieldContext.Provider>
  )
}

/**
 * The format to type, like "MM/DD/YYYY". The inputs are described by it.
 * @experimental
 */
function DatePickerHint({
  children = placeholder,
  ...props
}: PartProps<"text", DatePickerHintState>) {
  const picker = useDatePicker()
  useFlag(picker, "hinted")
  return usePart(picker, "hint", {}, { ...props, children }, "text")
}

const placeholder = (state: DatePickerHintState) => state.placeholder

/**
 * Clears the value.
 * @experimental
 */
const DatePickerClear = parts.Clear

/**
 * Selects the value it holds, like the last 7 days.
 * @experimental
 */
function DatePickerPreset({
  value,
  ...props
}: PartProps<"button", DatePickerPresetState> & { value: DatePickerValue }) {
  // Presets are told apart by their value.
  const part = { value, id: JSON.stringify(value) }
  return usePart(datePickerPrimitive, "preset", part, props, "button")
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between" },
})

export {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "./calendar"
export { createDatePickerController } from "@ui-sdk/core/date-picker"
export type {
  CalendarDayState,
  CalendarGridCell,
  CalendarGridState,
  CalendarHeadingState,
  CalendarStepState,
  CalendarWeekdayState,
  DateMatcher,
  DateMatchers,
  DatePickerApi,
  DatePickerChangeOptions,
  DatePickerClearState,
  DatePickerContentState,
  DatePickerController,
  DatePickerDismissReason,
  DatePickerHintState,
  DatePickerInputProps,
  DatePickerInputState,
  DatePickerMode,
  DatePickerMonthChangeReason,
  DatePickerOpenChangeReason,
  DatePickerOptions,
  DatePickerPresetProps,
  DatePickerPresetState,
  DatePickerPrimitive,
  DatePickerState,
  DatePickerTriggerState,
  DatePickerValue,
  DatePickerValueChangeReason,
  ISOMonth,
} from "@ui-sdk/core/date-picker"

export {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  type DatePickerProps,
  DatePickerTrigger,
}
