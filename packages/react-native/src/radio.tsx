import { SelectionRoot, SelectionItem } from "./selection-parts"

/** Owns a single radio value without hiding its children from screen readers. @experimental */
const RadioGroup = SelectionRoot

/** A radio announced with checked and disabled states. @experimental */
function Radio(props: Omit<Parameters<typeof SelectionItem>[0], "role">) {
  return <SelectionItem {...props} role="radio" />
}

export { RadioGroup, Radio }
