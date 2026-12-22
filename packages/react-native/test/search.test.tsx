import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Text } from "react-native"
import { Autocomplete, AutocompleteInput } from "../src/autocomplete"
import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  ComboboxValue,
} from "../src/combobox"
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPage,
} from "../src/command"

const press = (el: Parameters<typeof fireEvent.press>[0]) => fireEvent.press(el)
const fields = () =>
  screen.getAllByRole("combobox", { includeHiddenElements: true })
const field = () => fields().at(-1)!
const options = () => screen.queryAllByRole("option")
const option = (name: string) => screen.getByRole("option", { name })
const outside = () =>
  screen.getByTestId("ui-sdk-outside", { includeHiddenElements: true })

test("a combobox opens over its field, filters and fills it in", async () => {
  const onValueChange = jest.fn()
  await render(
    <Combobox
      onValueChange={onValueChange}
      items={["Apple", "Apricot", "Pear"]}
    >
      <ComboboxLabel>Fruit</ComboboxLabel>
      <ComboboxInput placeholder="Search" />
    </Combobox>
  )
  expect(fields()).toHaveLength(1)
  expect(field().props["aria-label"]).toBe("Fruit")
  await fireEvent(field(), "focus")
  expect(fields()).toHaveLength(2)
  expect(options()).toHaveLength(3)
  await fireEvent.changeText(field(), "ap")
  expect(options()).toHaveLength(2)
  await press(option("Apricot"))
  expect(onValueChange.mock.calls[0][0]).toBe("Apricot")
  expect(fields()).toHaveLength(1)
  expect(field().props.value).toBe("Apricot")
  // Text nobody chose goes back.
  await fireEvent(field(), "focus")
  await fireEvent.changeText(field(), "zz")
  await press(outside())
  expect(field().props.value).toBe("Apricot")
})

test("a combobox with chips adds, creates and removes", async () => {
  const onValueChange = jest.fn()
  const onCreate = jest.fn()
  await render(
    <Combobox multiple defaultValue={["a"]} onValueChange={onValueChange}>
      <ComboboxChips>
        <ComboboxValue>
          {({ value }) =>
            (value as string[]).map((entry) => (
              <ComboboxChip key={entry} value={entry} testID={`chip-${entry}`}>
                <ComboboxChipRemove aria-label={`Remove ${entry}`} />
              </ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxInput aria-label="Tags" />
      </ComboboxChips>
      <ComboboxContent>
        <ComboboxList>
          <ComboboxItem value="a" label="Alpha" />
          <ComboboxItem value="b">
            <ComboboxItemText>Beta</ComboboxItemText>
          </ComboboxItem>
          <ComboboxCreate onCreate={onCreate} />
        </ComboboxList>
        <ComboboxEmpty>
          <Text>Nothing</Text>
        </ComboboxEmpty>
      </ComboboxContent>
    </Combobox>
  )
  await fireEvent(field(), "focus")
  await press(option("Beta"))
  expect(onValueChange.mock.calls[0][0]).toEqual(["a", "b"])
  await fireEvent.changeText(field(), "gamma")
  await press(option("Create “gamma”"))
  expect(onCreate.mock.calls[0][0]).toBe("gamma")
  await press(outside())
  expect(screen.getByTestId("chip-b")).toBeTruthy()
  await press(screen.getByRole("button", { name: "Remove a" }))
  expect(onValueChange.mock.calls.at(-1)[0]).toEqual(["b"])
  expect(screen.queryByTestId("chip-a")).toBeNull()
})

test("an autocomplete takes any text, a suggestion or the return key", async () => {
  const onValueChange = jest.fn()
  const onSubmit = jest.fn()
  await render(
    <Autocomplete
      items={["react", "react native"]}
      onValueChange={onValueChange}
      onSubmit={onSubmit}
    >
      <AutocompleteInput aria-label="Search" />
    </Autocomplete>
  )
  await fireEvent(field(), "focus")
  await fireEvent.changeText(field(), "react n")
  expect(options()).toHaveLength(1)
  await press(option("react native"))
  expect(onValueChange.mock.calls.at(-1)[0]).toBe("react native")
  expect(fields()).toHaveLength(1)
  await fireEvent(field(), "focus")
  await fireEvent.changeText(field(), "other")
  await fireEvent(field(), "submitEditing")
  expect(onSubmit.mock.calls[0][0]).toBe("other")
  expect(fields()).toHaveLength(1)
  expect(field().props.value).toBe("other")
})

test("a command menu filters, runs and opens a page", async () => {
  const onAction = jest.fn()
  await render(
    <Command onAction={onAction}>
      <CommandInput aria-label="Search" />
      <CommandList>
        <CommandPage>
          <CommandItem value="new">New file</CommandItem>
          <CommandItem value="theme" page="theme">
            Theme
          </CommandItem>
        </CommandPage>
        <CommandPage value="theme">
          <CommandItem value="dark">Dark</CommandItem>
        </CommandPage>
      </CommandList>
      <CommandEmpty>
        <Text>Nothing</Text>
      </CommandEmpty>
    </Command>
  )
  await act(async () => {})
  expect(options()).toHaveLength(2)
  await fireEvent.changeText(field(), "new")
  expect(options()).toHaveLength(1)
  await fireEvent(field(), "submitEditing")
  expect(onAction.mock.calls[0][0]).toBe("new")
  await fireEvent.changeText(field(), "zz")
  expect(screen.getByText("Nothing")).toBeTruthy()
  await fireEvent.changeText(field(), "")
  await press(option("Theme"))
  expect(options()).toHaveLength(1)
  await press(option("Dark"))
  expect(onAction.mock.calls.at(-1)[0]).toBe("dark")
})
