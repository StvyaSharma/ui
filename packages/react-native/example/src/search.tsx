import { Text } from "react-native"
import {
  Autocomplete,
  AutocompleteInput,
} from "@ui-sdk/react-native/autocomplete"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxLabel,
} from "@ui-sdk/react-native/combobox"
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ui-sdk/react-native/command"
import { logger } from "./log"
import { theme } from "./theme"

const fruit = ["Apple", "Apricot", "Banana", "Cherry", "Mango", "Pear"]

function Search() {
  return (
    <>
      <Combobox items={fruit} onValueChange={logger("fruit")}>
        <ComboboxLabel style={theme.text}>Fruit</ComboboxLabel>
        <ComboboxInput
          testID="fruit"
          placeholder="Search fruit"
          style={theme.field}
        />
        <ComboboxContent style={theme.popup} />
      </Combobox>

      <Autocomplete items={fruit} onValueChange={logger("query")}>
        <AutocompleteInput
          aria-label="Query"
          testID="query"
          placeholder="Any text"
          style={theme.field}
        />
      </Autocomplete>

      <Command onAction={logger("command")} style={theme.popup}>
        <CommandInput
          aria-label="Commands"
          testID="command"
          placeholder="Type a command"
          style={theme.field}
        />
        <CommandList aria-label="Commands">
          {["Copy", "Paste", "Rename"].map((value) => (
            <CommandItem key={value} value={value} style={theme.item}>
              <Text>{value}</Text>
            </CommandItem>
          ))}
          <CommandEmpty>
            <Text>No commands</Text>
          </CommandEmpty>
        </CommandList>
      </Command>
    </>
  )
}

export { Search }
