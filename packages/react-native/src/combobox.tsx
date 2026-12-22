import {
  combobox as comboboxPrimitive,
  type ComboboxChipProps,
  type ComboboxChipState,
  type ComboboxClearProps,
  type ComboboxClearState,
  type ComboboxContentState,
  type ComboboxCreateProps,
  type ComboboxCreateState,
  type ComboboxEmptyState,
  type ComboboxInputState,
  type ComboboxItemIndicatorProps,
  type ComboboxItemIndicatorState,
  type ComboboxItemProps,
  type ComboboxItemState,
  type ComboboxItemTextState,
  type ComboboxOptions,
  type ComboboxSelectAllState,
  type ComboboxStatusState,
  type ComboboxTriggerState,
  type ComboboxValueProps,
  type ComboboxValueState,
  type ListData,
} from "@ui-sdk/core/combobox"
import {
  comboboxChips,
  comboboxClear,
  comboboxCreate,
  comboboxEmpty,
  comboboxItemIndicator,
  comboboxItemText,
  comboboxSelectAll,
  comboboxStatus,
  comboboxTrigger,
  comboboxValue,
  selectAllKey,
} from "@ui-sdk/core/renderer"
import * as React from "react"
import { createContext } from "./contexts"
import {
  hasChild,
  learnLabels,
  notLabel,
  NotPlaced,
  Placed,
  usePlaceContent,
  usePlacedContent,
} from "./children"
import { useFieldControl } from "./field-context"
import { ListItems, type ListParts } from "./list-items"
import { MatchedText, useListItem } from "./list-parts"
import {
  useControllerEntry,
  useFlag,
  useListed,
  useTrigger,
  type PlacementProps,
  type ReaderFocusProps,
} from "./popup"
import type { AnimationProps } from "./popup-parts"
import { mergeRefs } from "./render-element"
import {
  listProps,
  SearchContent,
  SearchField,
  SearchScope,
} from "./search-popup"
import type { Native } from "./text-control"
import {
  createParts,
  HandleScope,
  sharesProps,
  useAround,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(comboboxPrimitive, {
  group: "view",
  separator: "view",
})
sharesProps(comboboxPrimitive, "item")

const ChipContext = createContext<{ value: unknown } | null>(null)

function useCombobox() {
  return useHandle(comboboxPrimitive)
}

/**
 * The props of `Combobox`.
 * @experimental
 */
type ComboboxProps<
  T = string,
  Multiple extends boolean | undefined = false,
> = Omit<
  ComboboxOptions<T, Multiple>,
  | "autoComplete"
  | "container"
  | "form"
  | "loop"
  | "modal"
  | "openOnFocus"
  | "presentation"
> & { children?: React.ReactNode }

/**
 * A text field that filters a list as you type. Pressing the field opens the list over it, with the field on
 * top. `T` is inferred from `value`, `defaultValue`, `items` or `onValueChange`, and `multiple` makes the
 * value a list.
 * @experimental
 */
function Combobox<T = string, Multiple extends boolean | undefined = false>({
  children,
  ...options
}: ComboboxProps<T, Multiple>) {
  const field = useFieldControl()
  const combobox = usePrimitive(comboboxPrimitive, {
    ...(options as ComboboxOptions<any, any>),
    name: options.name ?? field?.name,
    disabled: options.disabled || field?.disabled,
  })
  useControllerEntry(options.controller, combobox)
  learnLabels(combobox.api.internal, children)
  // A data combobox renders its list, unless the app placed a ComboboxContent:
  // in the markup, or inside a component of its own.
  const found = hasChild(children, ComboboxContent)
  const [place, own] = usePlacedContent(!!options.items && !found)
  return (
    <HandleScope handle={combobox}>
      <SearchScope>
        <Placed value={place}>{children}</Placed>
        {options.items && !found && (
          <NotPlaced own={own}>
            <ComboboxContent />
          </NotPlaced>
        )}
      </SearchScope>
    </HandleScope>
  )
}

/**
 * A visible label for the field.
 * @experimental
 */
function ComboboxLabel(props: PartProps<"text">) {
  const combobox = useCombobox()
  useFlag(combobox, "labeled")
  return usePart(combobox, "label", {}, props, "text")
}

/**
 * The text field that filters the list and holds the chosen item's label. Put it beside the content, or inside
 * it, where it only searches.
 * @experimental
 */
function ComboboxInput(props: Native<ComboboxInputState>) {
  const combobox = useCombobox()
  const { instance, api } = combobox
  const text = React.useSyncExternalStore(
    instance.subscribe,
    () => instance.get().query
  )
  return (
    <SearchField
      handle={combobox}
      text={text}
      onType={(next, event, searches) =>
        searches
          ? api.internal.setQuery(next, {
              reason: "input-change",
              event,
              dirty: true,
            })
          : api.internal.typed(next, event)
      }
      props={props}
    />
  )
}

/**
 * A button that opens and closes the list.
 * @experimental
 */
function ComboboxTrigger({
  onPress,
  ref,
  ...props
}: PartProps<"button", ComboboxTriggerState>) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxTrigger)
  const trigger = useTrigger(combobox, onPress)
  return usePart(
    combobox,
    "trigger",
    {},
    {
      ...props,
      ref: ref ? mergeRefs(ref, trigger.ref) : trigger.ref,
      onPress: trigger.onPress,
    },
    "button"
  )
}

/**
 * The popup that holds the list. It opens over the field, at least as wide.
 * @experimental
 */
function ComboboxContent({
  children,
  ...props
}: PartProps<"view", ComboboxContentState> &
  PlacementProps &
  ReaderFocusProps &
  AnimationProps) {
  usePlaceContent()
  const combobox = useCombobox()
  // From the part's state, which subscribes, so items that arrive later render.
  const body = (state: ComboboxContentState) =>
    typeof children === "function"
      ? children(state)
      : (children ?? (state.items && combobox.state.items && <ComboboxList />))
  return (
    <SearchContent handle={combobox} props={props}>
      {body}
    </SearchContent>
  )
}

/**
 * The listbox, which scrolls. Without children, it renders the combobox's `items` that match.
 * @experimental
 */
function ComboboxList({
  children = listItems,
  ...props
}: PartProps<"scroll", ComboboxContentState>) {
  const combobox = useCombobox()
  useFlag(combobox, "listed")
  return usePart(
    combobox,
    "list",
    {},
    { ...listProps, ...props, children },
    "scroll"
  )
}

// From the part's state, so new items re-render the list. Without items it's empty.
const listItems = (state: ComboboxContentState) => (
  <ComboboxItems items={state.items} />
)

/**
 * Shown while no item matches the search.
 * @experimental
 */
function ComboboxEmpty({
  children,
  ...props
}: PartProps<"view", ComboboxEmptyState>) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxEmpty)
  const content = (state: ComboboxEmptyState) =>
    typeof children === "function"
      ? children(state)
      : state.empty
        ? children
        : null
  return usePart(combobox, "empty", {}, { ...props, children: content })
}

/**
 * Loading and result counts. Its content is yours, usually a function of its state.
 * @experimental
 */
function ComboboxStatus(props: PartProps<"view", ComboboxStatusState>) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxStatus)
  return usePart(combobox, "status", {}, props)
}

/**
 * An option. Pressing it selects it, or toggles it with `multiple`.
 * @experimental
 */
function ComboboxItem<T = string>({
  value,
  label,
  disabled,
  ...props
}: PartProps<"button", ComboboxItemState> &
  Omit<ComboboxItemProps<T>, "group" | "index">) {
  const combobox = useCombobox()
  const group = useAround(comboboxPrimitive, "group")?.id as string | undefined
  const ref = useListItem(combobox, { value, label, disabled, group }, props)
  return usePart(
    combobox,
    "item",
    {
      id: combobox.api.internal.keyOf(value),
      value,
      label,
      disabled,
      group,
    } as ComboboxItemProps,
    { ...props, ref },
    "button"
  )
}

/**
 * The item's text, with the part the search matched in bold. Without string content, it shows the item's label.
 * @experimental
 */
function ComboboxItemText({
  children,
  ...props
}: PartProps<"text", ComboboxItemTextState>) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxItemText)
  const item = useAround(comboboxPrimitive, "item")
  if (!item) {
    throw new Error("<ComboboxItemText> must be used inside <ComboboxItem>.")
  }
  const label = (item.label ?? item.value) as string
  const text = typeof children === "string" ? children : label
  const content =
    typeof children === "function"
      ? children
      : ({ segments }: ComboboxItemTextState) => (
          <MatchedText segments={segments} />
        )
  return usePart(
    combobox,
    "item-text",
    { id: item.value as string, text },
    { ...props, children: content },
    "text"
  )
}

/**
 * An option that selects every item that matches, with `multiple`: in its group inside a `ComboboxGroup`, or in the whole list.
 * @experimental
 */
function ComboboxSelectAll(props: PartProps<"button", ComboboxSelectAllState>) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxSelectAll)
  const id = selectAllKey(
    useAround(comboboxPrimitive, "group")?.id as string | undefined
  )
  return usePart(combobox, "select-all", { id }, props, "button")
}

/**
 * The check inside a selected item. Rendered while it's selected, or always with `keepMounted`.
 * @experimental
 */
const ComboboxItemIndicator = /* @__PURE__ */ notLabel(
  function ComboboxItemIndicator({
    keepMounted,
    ...props
  }: PartProps<"view", ComboboxItemIndicatorState> &
    ComboboxItemIndicatorProps) {
    const combobox = useCombobox()
    combobox.instance.use(comboboxItemIndicator)
    const item = useAround(comboboxPrimitive, "item")
    if (!item) {
      throw new Error(
        "<ComboboxItemIndicator> must be used inside <ComboboxItem>."
      )
    }
    const id = React.useId()
    return usePart(
      combobox,
      "item-indicator",
      { id, item: item.value as string | undefined, keepMounted },
      props
    )
  }
)

/**
 * A group of items, named by its `ComboboxGroupLabel`, and hidden while none of its items shows.
 * @experimental
 */
const ComboboxGroup = parts.Group

/**
 * The group's heading, which names the group.
 * @experimental
 */
function ComboboxGroupLabel(props: PartProps<"text">) {
  const combobox = useCombobox()
  const group = useAround(comboboxPrimitive, "group")?.id as string
  useListed(combobox, "groupLabels", group)
  return usePart(combobox, "group-label", { group }, props, "text")
}

/**
 * A line between items or groups, hidden from screen readers.
 * @experimental
 */
const ComboboxSeparator = parts.Separator

/**
 * An option that creates an item from the field's text. Shown while the text matches no item's label exactly.
 * @experimental
 */
function ComboboxCreate({
  onCreate,
  minLength,
  children = create,
  ...props
}: PartProps<"button", ComboboxCreateState> & ComboboxCreateProps) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxCreate)
  return usePart(
    combobox,
    "create",
    { onCreate, minLength },
    { ...props, children },
    "button"
  )
}

const create = (state: ComboboxCreateState) => `Create “${state.query}”`

/**
 * A button that empties the field and selects nothing. Shown while there's something to clear.
 * @experimental
 */
function ComboboxClear({
  keepMounted,
  ...props
}: PartProps<"button", ComboboxClearState> & ComboboxClearProps) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxClear)
  return usePart(combobox, "clear", { keepMounted }, props, "button")
}

/**
 * The selected value, as a function of its state, like one chip per value. Without children, the labels joined with commas, or "France, Chile and 2 more" with `maxLabels`. Renders no element of its own, so put it in a `Text`, or give it children.
 * @experimental
 */
function ComboboxValue({
  maxLabels,
  getMoreLabel,
  children,
}: ComboboxValueProps & {
  children?: React.ReactNode | ((state: ComboboxValueState) => React.ReactNode)
}) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxValue)
  // Its state, without an element.
  const value = (_props: unknown, state: ComboboxValueState) => (
    <>
      {typeof children === "function"
        ? children(state)
        : (children ?? state.label)}
    </>
  )
  return usePart(
    combobox,
    "value",
    { maxLabels, getMoreLabel },
    { render: value }
  )
}

/**
 * The selected values as chips, around the field.
 * @experimental
 */
function ComboboxChips(props: PartProps<"view">) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxChips)
  return usePart(combobox, "chips", {}, props)
}

/**
 * One selected value. Without children, it shows the value's label.
 * @experimental
 */
function ComboboxChip<T = string>({
  value,
  children = label,
  ...props
}: PartProps<"view", ComboboxChipState> & ComboboxChipProps<T>) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxChips)
  const part = { id: combobox.api.internal.keyOf(value), value }
  const chip = React.useMemo(() => ({ value }), [value])
  return (
    <ChipContext.Provider value={chip}>
      {usePart(combobox, "chip", part, { ...props, children })}
    </ChipContext.Provider>
  )
}

const label = (state: ComboboxChipState) => state.label

/**
 * A button inside a chip that removes its value. Name it with `aria-label`.
 * @experimental
 */
function ComboboxChipRemove(props: PartProps<"button", ComboboxClearState>) {
  const combobox = useCombobox()
  combobox.instance.use(comboboxChips)
  const chip = React.useContext(ChipContext)
  if (!chip) {
    throw new Error("<ComboboxChipRemove> must be used inside <ComboboxChip>.")
  }
  const { value } = chip
  const id = combobox.api.internal.keyOf(value)
  return usePart(combobox, "chip-remove", { id, value }, props, "button")
}

/**
 * Renders data items. Used by data comboboxes, and available for custom layouts.
 * @experimental
 */
function ComboboxItems({ items }: { items: ListData<unknown> }) {
  const combobox = useCombobox()
  return (
    <ListItems
      items={items}
      parts={listParts}
      keyOf={combobox.api.internal.keyOf}
    />
  )
}

const listParts: ListParts = {
  Item: ComboboxItem,
  Group: ComboboxGroup,
  GroupLabel: ComboboxGroupLabel,
  Separator: ComboboxSeparator,
}

export { createComboboxController } from "@ui-sdk/core/combobox"
// Core's `ComboboxValue` type ends in `Data` here, since the component has its name.
export type {
  ComboboxApi,
  ComboboxChangeOptions,
  ComboboxChipProps,
  ComboboxChipState,
  ComboboxClearProps,
  ComboboxClearState,
  ComboboxContentState,
  ComboboxController,
  ComboboxCreateProps,
  ComboboxCreateState,
  ComboboxDismissReason,
  ComboboxEmptyState,
  ComboboxInputState,
  ComboboxItemIndicatorProps,
  ComboboxItemIndicatorState,
  ComboboxItemProps,
  ComboboxItemState,
  ComboboxItemTextState,
  ComboboxOpenChangeReason,
  ComboboxOptions,
  ComboboxPrimitive,
  ComboboxQueryChangeReason,
  ComboboxSelectAllState,
  ComboboxStatusState,
  ComboboxTriggerState,
  ComboboxValue as ComboboxValueData,
  ComboboxValueChangeReason,
  ComboboxValueProps,
  ComboboxValueState,
  ListAnnouncement,
  ListData,
  ListFilter,
  ListGroup,
  ListHighlightDetails,
  ListItem,
  ListSeparator,
  MatchSegment,
} from "@ui-sdk/core/combobox"

export {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxClear,
  ComboboxContent,
  ComboboxCreate,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxItems,
  ComboboxItemText,
  ComboboxLabel,
  ComboboxList,
  type ComboboxProps,
  ComboboxSelectAll,
  ComboboxSeparator,
  ComboboxStatus,
  ComboboxTrigger,
  ComboboxValue,
}
