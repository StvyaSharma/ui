import { act, fireEvent, render, screen } from "@testing-library/react-native"
import { Text } from "react-native"
import {
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxItemIndicator,
} from "../src/listbox"
import {
  Select,
  SelectClear,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectGroupLabel,
  SelectInput,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLabel,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "../src/select"

const press = (el: Parameters<typeof fireEvent.press>[0]) => fireEvent.press(el)
const trigger = () =>
  screen.getByRole("combobox", { name: "Fruit", includeHiddenElements: true })
const option = (name: string) => screen.getByRole("option", { name })

test("a listbox selects one option, and shows its check", async () => {
  const onValueChange = jest.fn()
  await render(
    <Listbox
      aria-label="Fruit"
      testID="list"
      defaultValue="apple"
      onValueChange={onValueChange}
    >
      <ListboxGroup testID="group">
        <ListboxGroupLabel>Common</ListboxGroupLabel>
        {["apple", "pear"].map((name) => (
          <ListboxItem key={name} value={name}>
            {name}
            <ListboxItemIndicator testID={`check-${name}`} />
          </ListboxItem>
        ))}
      </ListboxGroup>
      <ListboxItem value="kiwi" disabled>
        kiwi
      </ListboxItem>
    </Listbox>
  )
  expect(screen.getByTestId("list").props["aria-label"]).toBe("Fruit")
  expect(screen.getByTestId("group").props["aria-label"]).toBe("Common")
  expect(option("apple")).toBeSelected()
  await press(option("kiwi"))
  expect(onValueChange).not.toHaveBeenCalled()
  await press(option("pear"))
  expect(onValueChange.mock.calls[0][0]).toBe("pear")
  expect(option("pear")).toBeSelected()
  expect(option("apple")).not.toBeSelected()
  expect(
    screen.getByTestId("check-pear", { includeHiddenElements: true })
  ).toBeTruthy()
})

test("a data listbox takes several values", async () => {
  const onValueChange = jest.fn()
  await render(
    <Listbox
      aria-label="Tags"
      multiple
      items={["a", "b"]}
      onValueChange={onValueChange}
    />
  )
  await press(option("a"))
  await press(option("b"))
  expect(onValueChange.mock.calls.at(-1)[0]).toEqual(["a", "b"])
})

test("a select shows its value on the trigger, and closes on a choice", async () => {
  const onValueChange = jest.fn()
  await render(
    <Select onValueChange={onValueChange}>
      <SelectLabel>Fruit</SelectLabel>
      <SelectTrigger>
        <SelectValue placeholder="Pick one" />
      </SelectTrigger>
      <SelectContent testID="content">
        <SelectGroup>
          <SelectGroupLabel>Common</SelectGroupLabel>
          <SelectItem value="apple">
            <SelectItemText>Apple</SelectItemText>
            <SelectItemIndicator testID="check" />
          </SelectItem>
          <SelectItem value="pear">Pear</SelectItem>
        </SelectGroup>
      </SelectContent>
      <SelectClear>
        <Text>Clear</Text>
      </SelectClear>
    </Select>
  )
  expect(screen.getByText("Pick one")).toBeTruthy()
  expect(screen.queryByTestId("content")).toBeNull()
  await press(trigger())
  expect(screen.getByTestId("content")).toBeTruthy()
  await press(option("Pear"))
  expect(screen.queryByTestId("content")).toBeNull()
  expect(onValueChange.mock.calls[0][0]).toBe("pear")
  expect(screen.getByText("Pear")).toBeTruthy()
  expect(trigger()).toHaveAccessibilityValue({ text: "Pear" })
  await press(screen.getByRole("button", { name: "Clear" }))
  expect(screen.getByText("Pick one")).toBeTruthy()
})

test("a select filters its items by what's typed", async () => {
  await render(
    <Select items={["Apple", "Apricot", "Pear"]} multiple>
      <SelectTrigger aria-label="Fruit" />
      <SelectContent>
        <SelectInput aria-label="Search" testID="search" />
        <SelectList />
        <SelectEmpty>
          <Text>Nothing</Text>
        </SelectEmpty>
      </SelectContent>
    </Select>
  )
  await press(trigger())
  expect(screen.getAllByRole("option")).toHaveLength(3)
  await fireEvent.changeText(screen.getByTestId("search"), "ap")
  expect(screen.getAllByRole("option")).toHaveLength(2)
  await fireEvent.changeText(screen.getByTestId("search"), "zz")
  expect(screen.queryByRole("option")).toBeNull()
  expect(screen.getByText("Nothing")).toBeTruthy()
  await fireEvent.changeText(screen.getByTestId("search"), "")
  await press(option("Apple"))
  await press(option("Pear"))
  expect(option("Apple")).toBeSelected()
  await act(async () => {})
  expect(trigger()).toHaveAccessibilityValue({ text: "Apple, Pear" })
})
