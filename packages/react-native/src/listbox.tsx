import {
  listbox as listboxPrimitive,
  type ListboxItemProps,
  type ListboxItemState,
  type ListboxOptions,
  type ListboxState,
  type ListData,
} from "@ui-sdk/core/listbox"
import { notLabel } from "./children"
import { controlRender, useFieldControl } from "./field-context"
import { ListItems, type ListParts } from "./list-items"
import { useListItem } from "./list-parts"
import { useListed } from "./popup"
import {
  createParts,
  sharesProps,
  useAround,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(listboxPrimitive, {
  "item-indicator": "view",
  group: "view",
  separator: "view",
})
sharesProps(listboxPrimitive, "item")

/**
 * The props of `Listbox`.
 * @experimental
 */
type ListboxProps<
  T = string,
  Multiple extends boolean | undefined = false,
> = Omit<PartProps<"view", ListboxState>, keyof ListboxOptions> &
  Omit<
    ListboxOptions<T, Multiple>,
    "activation" | "form" | "keepInView" | "loop" | "virtualFocus"
  >

/**
 * An always-visible list to choose one option from, or several.
 * `T` is inferred from `value`, `defaultValue`, `items` or `onValueChange`, and
 * `multiple` makes the value a list.
 * @experimental
 */
function Listbox<T = string, Multiple extends boolean | undefined = false>({
  value,
  defaultValue,
  onValueChange,
  multiple,
  deselectable,
  orientation,
  items,
  itemToValue,
  isItemEqualToValue,
  onHighlight,
  disabled,
  readOnly,
  required,
  name,
  controller,
  debug,
  render,
  children,
  ...props
}: ListboxProps<T, Multiple>) {
  const field = useFieldControl(props)
  const listbox = usePrimitive(listboxPrimitive, {
    value,
    defaultValue,
    onValueChange,
    multiple,
    deselectable,
    orientation,
    items,
    itemToValue,
    isItemEqualToValue,
    onHighlight,
    readOnly,
    required,
    controller,
    debug,
    name: name ?? field?.name,
    disabled: disabled || field?.disabled,
  } as ListboxOptions<any, any>)
  // Without children, a data listbox renders its items.
  const content = (state: ListboxState) =>
    typeof children === "function"
      ? children(state)
      : (children ?? (items && <ListboxItems items={state.items} />))
  // The props left once the options are taken out, which TypeScript can't see for every `Multiple`.
  const element = props as PartProps<"view", ListboxState>
  return usePart(
    listbox,
    "root",
    {},
    {
      ...element,
      children: content,
      render: controlRender(field, "view", render),
    }
  )
}

/**
 * An option. Pressing it selects it, or toggles it with `multiple`.
 * @experimental
 */
function ListboxItem<T = string>({
  value,
  label,
  disabled,
  ...props
}: PartProps<"button", ListboxItemState> &
  Omit<ListboxItemProps<T>, "group" | "index">) {
  const listbox = useHandle(listboxPrimitive)
  const group = useAround(listboxPrimitive, "group")?.id as string | undefined
  const ref = useListItem(listbox, { value, label, disabled, group }, props)
  return usePart(
    listbox,
    "item",
    {
      id: listbox.api.internal.keyOf(value),
      value,
      label,
      disabled,
      group,
    } as ListboxItemProps,
    { ...props, ref },
    "button"
  )
}

/**
 * The check inside a selected item. Rendered while it's selected, or always with `keepMounted`.
 * @experimental
 */
const ListboxItemIndicator = /* @__PURE__ */ notLabel(parts.ItemIndicator)

/**
 * A group of items, named by its `ListboxGroupLabel`.
 * @experimental
 */
const ListboxGroup = parts.Group

/**
 * The group's heading, which names the group.
 * @experimental
 */
function ListboxGroupLabel(props: PartProps<"text">) {
  const listbox = useHandle(listboxPrimitive)
  const group = useAround(listboxPrimitive, "group")?.id as string
  useListed(listbox, "groupLabels", group)
  return usePart(listbox, "group-label", { group }, props, "text")
}

/**
 * A line between items or groups, hidden from screen readers.
 * @experimental
 */
const ListboxSeparator = parts.Separator

/**
 * Renders data items. Used by data listboxes, and available for custom layouts.
 * @experimental
 */
function ListboxItems({ items }: { items: ListData<unknown> }) {
  const listbox = useHandle(listboxPrimitive)
  return (
    <ListItems
      items={items}
      parts={listParts}
      keyOf={listbox.api.internal.keyOf}
    />
  )
}

const listParts: ListParts = {
  Item: ListboxItem,
  Group: ListboxGroup,
  GroupLabel: ListboxGroupLabel,
  Separator: ListboxSeparator,
}

export { createListboxController } from "@ui-sdk/core/listbox"
export type {
  ListboxApi,
  ListboxChangeOptions,
  ListboxController,
  ListboxItemIndicatorProps,
  ListboxItemIndicatorState,
  ListboxItemProps,
  ListboxItemState,
  ListboxOptions,
  ListboxPrimitive,
  ListboxState,
  ListboxValue,
  ListboxValueChangeReason,
  ListData,
  ListGroup,
  ListHighlightDetails,
  ListItem,
  ListSeparator,
} from "@ui-sdk/core/listbox"

export {
  Listbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxItemIndicator,
  ListboxItems,
  type ListboxProps,
  ListboxSeparator,
}
