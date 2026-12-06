import { fireEvent, render, screen } from "@testing-library/react-native"
import { TokenInputExample } from "../../../apps/native-example/TokenInputExample"

test("a mention suggestion preserves preceding text and submits structured tokens", () => {
  render(<TokenInputExample />)
  fireEvent.changeText(screen.getByLabelText("Message"), "Hello @ko")
  expect(
    screen.queryByRole("button", { name: "Mention Hollis Grant" })
  ).toBeNull()
  fireEvent.press(screen.getByRole("button", { name: "Mention Kofi Mensah" }))
  expect(screen.getByText("Hello ")).toBeTruthy()
  expect(screen.getByText("@Kofi Mensah")).toBeTruthy()
  fireEvent.changeText(screen.getByLabelText("Message"), " welcome")
  fireEvent.press(screen.getByRole("button", { name: "Send message" }))
  expect(screen.getByText(/"type": "mention"/).props.children).toBe(
    JSON.stringify(
      [
        "Hello ",
        { type: "mention", value: "kofi", label: "Kofi Mensah" },
        " welcome",
      ],
      null,
      2
    )
  )
  expect(
    screen.queryByRole("button", { name: "Remove mention Kofi Mensah" })
  ).toBeNull()
})

test("removing one mention preserves another occurrence of the same person", () => {
  render(<TokenInputExample />)
  for (let count = 0; count < 2; count++) {
    fireEvent.changeText(screen.getByLabelText("Message"), "@ko")
    fireEvent.press(screen.getByRole("button", { name: "Mention Kofi Mensah" }))
  }
  fireEvent.press(
    screen.getAllByRole("button", { name: "Remove mention Kofi Mensah" })[0]
  )
  expect(
    screen.getAllByRole("button", { name: "Remove mention Kofi Mensah" })
  ).toHaveLength(1)
})

test("empty messages cannot send and unmatched suggestions can be cleared", () => {
  render(<TokenInputExample />)
  expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled()
  fireEvent.changeText(screen.getByLabelText("Message"), "@zzzz")
  expect(screen.getByText("No matching people")).toBeTruthy()
  fireEvent.press(screen.getByRole("button", { name: "Clear message" }))
  expect(screen.getByLabelText("Message")).toHaveProp("value", "")
  expect(screen.queryByText("No matching people")).toBeNull()
})
