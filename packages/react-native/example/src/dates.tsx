import { StyleSheet, Text, View } from "react-native"
import {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/react-native/calendar"
import {
  DatePicker,
  DatePickerContent,
  DatePickerInput,
  DatePickerTrigger,
} from "@ui-sdk/react-native/date-picker"
import { TimeInput } from "@ui-sdk/react-native/time-input"
import { logger } from "./log"
import { theme } from "./theme"

function Dates() {
  return (
    <>
      <Calendar locale="en-US" today="2026-10-15" onValueChange={logger("day")}>
        <View style={[theme.row, styles.header]}>
          <CalendarPrevious testID="previous-month" style={theme.item}>
            <Text>‹</Text>
          </CalendarPrevious>
          <CalendarHeading style={theme.text} />
          <CalendarNext testID="next-month" style={theme.item}>
            <Text>›</Text>
          </CalendarNext>
        </View>
        <CalendarGrid>
          <CalendarWeekdays />
          <CalendarWeeks>
            {(cell) => (
              <CalendarDay
                value={cell.date}
                style={(state) => [
                  styles.day,
                  state.selected && theme.selected,
                  state.outside && theme.disabled,
                ]}
              />
            )}
          </CalendarWeeks>
        </CalendarGrid>
      </Calendar>

      <DatePicker
        locale="en-US"
        today="2026-10-15"
        onValueChange={logger("due")}
      >
        <View style={theme.row}>
          <DatePickerInput
            aria-label="Due"
            testID="due"
            style={[theme.field, styles.input]}
          />
          <DatePickerTrigger testID="due-open" style={theme.button}>
            <Text style={theme.buttonText}>Pick</Text>
          </DatePickerTrigger>
        </View>
        <DatePickerContent style={theme.popup} />
      </DatePicker>

      <TimeInput
        aria-label="Starts"
        locale="en-US"
        defaultValue="09:30"
        onValueChange={logger("starts")}
        style={theme.field}
      />
    </>
  )
}

const styles = StyleSheet.create({
  day: {
    alignItems: "center",
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
  },
  header: { justifyContent: "space-between" },
  input: { flex: 1 },
})

export { Dates }
