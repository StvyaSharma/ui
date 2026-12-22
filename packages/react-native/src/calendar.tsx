import {
  calendar as calendarPrimitive,
  type CalendarDayState,
  type CalendarGridCell,
  type CalendarGridState,
  type CalendarHeadingState,
  type CalendarOptions,
  type CalendarState,
  type CalendarStepState,
  type CalendarWeekdayState,
} from "@ui-sdk/core/calendar"
import * as React from "react"
import { StyleSheet, View, type ViewProps } from "react-native"
import { CalendarContext, GridContext } from "./calendar-context"
import { usePart, usePrimitive, type PartProps } from "./use-primitive"

function useCalendar(part: string) {
  const context = React.useContext(CalendarContext)
  if (!context) {
    throw new Error(
      `${part} must be used inside <Calendar> or <DatePickerContent>.`
    )
  }
  return context
}

function useGrid(part: string) {
  const context = React.useContext(GridContext)
  if (!context) {
    throw new Error(`${part} must be used inside <CalendarGrid>.`)
  }
  return context
}

/**
 * The props of `Calendar`.
 * @experimental
 */
type CalendarProps = CalendarOptions & PartProps<"view", CalendarState>

/**
 * Months of days to pick from. Without children it renders a heading,
 * Previous and Next, and a grid for each month.
 * @experimental
 */
function Calendar({
  mode,
  value,
  defaultValue,
  onValueChange,
  month,
  defaultMonth,
  onMonthChange,
  min,
  max,
  unavailable,
  disabled,
  readOnly,
  deselectable,
  onFocusedChange,
  onAnchorChange,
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
  controller,
  debug,
  children,
  ...props
}: CalendarProps) {
  const calendar = usePrimitive(calendarPrimitive, {
    mode,
    value,
    defaultValue,
    onValueChange,
    month,
    defaultMonth,
    onMonthChange,
    min,
    max,
    unavailable,
    disabled,
    readOnly,
    deselectable,
    onFocusedChange,
    onAnchorChange,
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
    controller,
    debug,
  })
  const { readToday } = calendar.api.internal
  React.useLayoutEffect(readToday, [today, timeZone])
  const content = children ?? (
    <>
      <View style={styles.header}>
        <CalendarPrevious />
        <CalendarHeading />
        <CalendarNext />
      </View>
      {Array.from(
        { length: Math.max(1, Math.floor(months ?? 1) || 1) },
        (_, at) => (
          <CalendarGrid key={at} offset={at} />
        )
      )}
    </>
  )
  return (
    // In a context of its own, since a Date Picker renders the same parts over its own primitive.
    <CalendarContext.Provider value={calendar}>
      {usePart(calendar, "root", {}, { ...props, children: content })}
    </CalendarContext.Provider>
  )
}

/**
 * The months shown, like "October 2026". Screen readers hear it change.
 * @experimental
 */
function CalendarHeading({
  children = label,
  ...props
}: PartProps<"text", CalendarHeadingState>) {
  return usePart(
    useCalendar("CalendarHeading"),
    "heading",
    {},
    { ...props, children },
    "text"
  )
}

const label = (state: { label: string }) => state.label

type StepProps = PartProps<"button", CalendarStepState>

function useStep(
  name: "previous" | "next",
  part: string,
  { children, ...props }: StepProps
) {
  const content = children ?? (name === "previous" ? "‹" : "›")
  return usePart(
    useCalendar(part),
    name,
    {},
    { ...props, children: content },
    "button"
  )
}

/**
 * Shows the month before. Named "Previous month"; pass `aria-label` in another language.
 * @experimental
 */
function CalendarPrevious(props: StepProps) {
  return useStep("previous", "CalendarPrevious", props)
}

/**
 * Shows the month after. Named "Next month"; pass `aria-label` in another language.
 * @experimental
 */
function CalendarNext(props: StepProps) {
  return useStep("next", "CalendarNext", props)
}

/**
 * One month's grid. `offset` picks which of the months shown, from 0.
 * Without children it renders its weekdays and weeks.
 * @experimental
 */
function CalendarGrid({
  offset = 0,
  children = defaultGrid,
  ...props
}: PartProps<"view", CalendarGridState> & { offset?: number }) {
  // Grids are told apart by their offset. The parts inside read the grid's state.
  const content = (state: CalendarGridState) => (
    <GridScope offset={offset} state={state}>
      {typeof children === "function" ? children(state) : children}
    </GridScope>
  )
  return usePart(
    useCalendar("CalendarGrid"),
    "grid",
    { offset, id: String(offset) },
    { ...props, children: content },
    "view"
  )
}

const defaultGrid = (
  <>
    <CalendarWeekdays />
    <CalendarWeeks />
  </>
)

function GridScope({
  offset,
  state,
  children,
}: {
  offset: number
  state: CalendarGridState
  children: React.ReactNode
}) {
  const grid = React.useMemo(
    () => ({ offset, state }),
    [offset, state.month, state.weeks]
  )
  return <GridContext.Provider value={grid}>{children}</GridContext.Provider>
}

/**
 * The row of weekday names, a weekday in each column. Hidden from screen readers, which hear the whole date on
 * each day. Its children can be a function of the column's index that renders it.
 * @experimental
 */
function CalendarWeekdays({
  children,
  style,
  ...props
}: Omit<ViewProps, "children"> & {
  children?: (index: number) => React.ReactNode
}) {
  const { state } = useGrid("CalendarWeekdays")
  return (
    <View aria-hidden {...props} style={[styles.row, style]}>
      {state.weekdays.map((weekday, index) => (
        <React.Fragment key={weekday}>
          {children ? children(index) : <CalendarWeekday index={index} />}
        </React.Fragment>
      ))}
    </View>
  )
}

/**
 * A weekday at the top of its column. Shows its name in `weekdayFormat` unless it has children.
 * @experimental
 */
function CalendarWeekday({
  index,
  children = label,
  style,
  ...props
}: PartProps<"text", CalendarWeekdayState> & { index: number }) {
  const { offset } = useGrid("CalendarWeekday")
  return usePart(
    useCalendar("CalendarWeekday"),
    "weekday",
    { index, id: `${offset}-${index}` } as { index: number },
    {
      ...props,
      children,
      style: (state) => [
        styles.weekday,
        typeof style === "function" ? style(state) : style,
      ],
    },
    "text"
  )
}

/**
 * The weeks of the grid's month, a row each, with a day in each cell. Its children can be a function of a cell
 * that renders its day, like `(cell) => <CalendarDay value={cell.date} style={…} />`. A cell that shows
 * nothing stays empty.
 * @experimental
 */
function CalendarWeeks({
  children,
  weekStyle,
  ...props
}: Omit<ViewProps, "children"> & {
  children?: (cell: CalendarGridCell) => React.ReactNode
  /** Styles each week's row. */
  weekStyle?: ViewProps["style"]
}) {
  const { state } = useGrid("CalendarWeeks")
  return (
    <View {...props}>
      {state.weeks.map((week) => (
        <View key={week[0]!.date} style={[styles.row, weekStyle]}>
          {week.map((cell) =>
            cell.hidden ? (
              <View key={cell.date} style={styles.cell} />
            ) : (
              <React.Fragment key={cell.date}>
                {children ? children(cell) : <CalendarDay value={cell.date} />}
              </React.Fragment>
            )
          )}
        </View>
      ))}
    </View>
  )
}

/**
 * A day. Shows the day of the month unless it has children, and screen readers hear the whole date.
 * @experimental
 */
function CalendarDay({
  value,
  children = label,
  style,
  ...props
}: PartProps<"button", CalendarDayState> & { value: string }) {
  const grid = React.useContext(GridContext)
  return usePart(
    useCalendar("CalendarDay"),
    "day",
    { value, offset: grid?.offset ?? 0 },
    {
      ...props,
      children,
      style: (state) => [
        styles.cell,
        typeof style === "function" ? style(state) : style,
      ],
    },
    "button"
  )
}

const styles = StyleSheet.create({
  cell: { alignItems: "center", flex: 1, justifyContent: "center" },
  header: { flexDirection: "row", justifyContent: "space-between" },
  row: { flexDirection: "row" },
  weekday: { flex: 1, textAlign: "center" },
})

export { createCalendarController } from "@ui-sdk/core/calendar"
export type {
  CalendarAnchorChangeReason,
  CalendarApi,
  CalendarChangeOptions,
  CalendarController,
  CalendarDayProps,
  CalendarDayState,
  CalendarFocusedChangeReason,
  CalendarGridCell,
  CalendarGridState,
  CalendarHeadingState,
  CalendarMode,
  CalendarMonthChangeReason,
  CalendarOptions,
  CalendarPrimitive,
  CalendarState,
  CalendarStepState,
  CalendarValue,
  CalendarValueChangeReason,
  CalendarWeekdayProps,
  CalendarWeekdayState,
  DateMatcher,
  DateMatchers,
  ISOMonth,
} from "@ui-sdk/core/calendar"

export {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  type CalendarProps,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
}
