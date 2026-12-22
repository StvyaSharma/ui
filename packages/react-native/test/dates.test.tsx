import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Text } from "react-native"
import {
  Calendar,
  CalendarDay,
  CalendarGrid,
  CalendarWeeks,
} from "../src/calendar"
import { DateInput } from "../src/date-input"
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
} from "../src/date-picker"
import { TimeInput } from "../src/time-input"

const press = (el: Parameters<typeof fireEvent.press>[0]) => fireEvent.press(el)

test("a calendar shows a month, turns it and picks a day", async () => {
  const onValueChange = jest.fn()
  await render(
    <Calendar
      locale="en-US"
      today="2026-10-15"
      onValueChange={onValueChange}
      unavailable={["2026-11-09"]}
    />
  )
  screen.getByText("October 2026")
  await press(screen.getByRole("button", { name: /next/i }))
  screen.getByText("November 2026")
  await press(screen.getByRole("button", { name: /November 9, 2026/ }))
  expect(onValueChange).not.toHaveBeenCalled()
  await press(screen.getByRole("button", { name: /November 10, 2026/ }))
  expect(onValueChange.mock.calls[0]).toMatchObject([
    "2026-11-10",
    { reason: "item-press" },
  ])
  expect(
    screen.getByRole("button", { name: /November 10, 2026/ })
  ).toBeSelected()
})

test("a range takes two presses, and days render their own content", async () => {
  const onValueChange = jest.fn()
  await render(
    <Calendar
      mode="range"
      locale="en-US"
      defaultMonth="2026-10"
      onValueChange={onValueChange}
    >
      <CalendarGrid>
        <CalendarWeeks>
          {(cell) => (
            <CalendarDay value={cell.date}>
              {(state) => (
                <Text testID={cell.date}>{state.inRange ? "in" : "out"}</Text>
              )}
            </CalendarDay>
          )}
        </CalendarWeeks>
      </CalendarGrid>
    </Calendar>
  )
  await press(screen.getByTestId("2026-10-05"))
  expect(onValueChange).not.toHaveBeenCalled()
  await press(screen.getByTestId("2026-10-08"))
  expect(onValueChange.mock.calls[0]![0]).toEqual(["2026-10-05", "2026-10-08"])
  expect(screen.getByTestId("2026-10-06")).toHaveTextContent("in")
  expect(screen.getByTestId("2026-10-12")).toHaveTextContent("out")
})

test("digits fill a date's segments, move on and empty again", async () => {
  const onValueChange = jest.fn()
  await render(
    <DateInput aria-label="Due" locale="en-US" onValueChange={onValueChange} />
  )
  const field = (name: RegExp) => screen.getByLabelText(name)
  await fireEvent.changeText(field(/month/i), "1")
  expect(field(/month/i).props.value).toBe("1")
  await fireEvent.changeText(field(/month/i), "12")
  await fireEvent.changeText(field(/day/i), "5")
  let year = ""
  for (const digit of "2026") {
    year += digit
    await fireEvent.changeText(field(/year/i), year)
  }
  expect(onValueChange).toHaveBeenCalledTimes(1)
  expect(onValueChange.mock.calls[0]![0]).toBe("2026-12-05")
  await fireEvent.changeText(field(/day/i), "")
  expect(onValueChange.mock.calls[1]![0]).toBe(null)
  expect(field(/day/i).props.value).toBe("")
})

test("a screen reader steps a time", async () => {
  const onValueChange = jest.fn()
  await render(
    <TimeInput
      aria-label="Starts"
      locale="en-US"
      defaultValue="09:30"
      onValueChange={onValueChange}
    />
  )
  const step = (name: RegExp, actionName: string) =>
    fireEvent(screen.getByLabelText(name), "accessibilityAction", {
      nativeEvent: { actionName },
    })
  await step(/hour/i, "increment")
  expect(onValueChange).toHaveBeenLastCalledWith("10:30", expect.anything())
  await step(/minute/i, "decrement")
  expect(onValueChange).toHaveBeenLastCalledWith("10:29", expect.anything())
  await fireEvent.changeText(screen.getByLabelText(/am|pm|period/i), "p")
  expect(onValueChange).toHaveBeenLastCalledWith("22:29", expect.anything())
})

test("a date is typed or picked in the popup", async () => {
  const onValueChange = jest.fn()
  await render(
    <DatePicker locale="en-US" today="2026-10-15" onValueChange={onValueChange}>
      <DatePickerInput aria-label="Date" />
      <DatePickerHint />
      <DatePickerTrigger />
      <DatePickerClear>Clear</DatePickerClear>
      <DatePickerPreset value="2026-01-01">New year</DatePickerPreset>
      <DatePickerContent />
    </DatePicker>
  )
  const input = screen.getByLabelText("Date")
  screen.getByText("MM/DD/YYYY")
  await fireEvent.changeText(input, "10/20/2026")
  expect(input.props.value).toBe("10/20/2026")
  await fireEvent(input, "blur")
  expect(onValueChange).toHaveBeenLastCalledWith(
    "2026-10-20",
    expect.objectContaining({ reason: "input-commit" })
  )
  await press(screen.getByRole("button", { name: /choose date/i }))
  await act(async () => {})
  await press(screen.getByRole("button", { name: /October 22, 2026/ }))
  expect(onValueChange).toHaveBeenLastCalledWith(
    "2026-10-22",
    expect.objectContaining({ reason: "item-press" })
  )
  expect(screen.getByLabelText("Date").props.value).toBe("10/22/2026")
  await press(screen.getByText("New year"))
  expect(onValueChange).toHaveBeenLastCalledWith(
    "2026-01-01",
    expect.anything()
  )
  await press(screen.getByText("Clear"))
  expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything())
})
