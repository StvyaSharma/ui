import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Text } from "react-native"
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputIncrement,
} from "../src/number-input"
import { OTPInput, OTPInputGroup, OTPInputSlot } from "../src/otp-input"
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "../src/password-input"

const press = (el: Parameters<typeof fireEvent.press>[0]) => fireEvent.press(el)

test("a password hides what's typed until it's shown", async () => {
  const onValueChange = jest.fn()
  await render(
    <PasswordInput onValueChange={onValueChange}>
      <PasswordInputControl aria-label="Password" testID="control" />
      <PasswordInputToggle aria-label="Show password" />
    </PasswordInput>
  )
  const control = screen.getByTestId("control")
  expect(control.props.secureTextEntry).toBe(true)
  await fireEvent.changeText(control, "hunter2")
  expect(onValueChange.mock.calls[0]).toMatchObject([
    "hunter2",
    { reason: "input-change" },
  ])
  expect(control.props.value).toBe("hunter2")
  await press(screen.getByRole("button", { name: "Show password" }))
  expect(control.props.secureTextEntry).toBe(false)
  expect(screen.getByRole("button", { name: "Show password" })).toBeSelected()
})

test("a code fills its slots, drops what doesn't fit and commits", async () => {
  const onValueCommit = jest.fn()
  await render(
    <OTPInput
      aria-label="Code"
      testID="root"
      maxLength={4}
      onValueCommit={onValueCommit}
    >
      <OTPInputGroup>
        {[0, 1, 2, 3].map((index) => (
          <OTPInputSlot
            key={index}
            index={index}
            testID={`slot-${index}`}
            style={(state) => ({ opacity: state.active ? 1 : 0.5 })}
          />
        ))}
      </OTPInputGroup>
    </OTPInput>
  )
  const input = screen.getByLabelText("Code")
  const slot = (index: number) =>
    screen.getByTestId(`slot-${index}`, { includeHiddenElements: true })
  await fireEvent(input, "focus")
  expect(slot(0)).toHaveStyle({ opacity: 1 })
  await fireEvent.changeText(input, "1a")
  expect(input.props.value).toBe("1")
  expect(slot(0)).toHaveTextContent("1")
  expect(slot(1)).toHaveStyle({ opacity: 1 })
  await fireEvent.changeText(input, "12-34")
  expect(input.props.value).toBe("1234")
  expect(onValueCommit).toHaveBeenCalledTimes(1)
  expect(onValueCommit.mock.calls[0][0]).toBe("1234")
})

test("a number input types, clamps, steps and repeats while held", async () => {
  jest.useFakeTimers()
  const onValueChange = jest.fn()
  await render(
    <NumberInput
      defaultValue={1}
      min={0}
      max={1000}
      locale="en-US"
      onValueChange={onValueChange}
    >
      <NumberInputDecrement>
        <Text>Less</Text>
      </NumberInputDecrement>
      <NumberInputControl aria-label="Guests" />
      <NumberInputIncrement>
        <Text>More</Text>
      </NumberInputIncrement>
    </NumberInput>
  )
  const control = screen.getByLabelText("Guests")
  const more = screen.getByRole("button", { name: "More" })
  const less = screen.getByRole("button", { name: "Less" })
  await press(more)
  expect(control.props.value).toBe("2")
  expect(onValueChange.mock.calls[0]).toMatchObject([
    2,
    { reason: "increment-press", source: "touch" },
  ])
  await fireEvent.changeText(control, "1500")
  await fireEvent(control, "blur")
  expect(control.props.value).toBe("1,000")
  await fireEvent(control, "accessibilityAction", {
    nativeEvent: { actionName: "decrement" },
  })
  expect(control.props.value).toBe("999")
  await fireEvent.changeText(control, "3")
  await fireEvent(less, "longPress")
  await act(async () => void jest.advanceTimersByTime(500))
  await fireEvent(less, "pressOut")
  expect(control.props.value).toBe("0")
  expect(less).toBeDisabled()
  jest.useRealTimers()
})
