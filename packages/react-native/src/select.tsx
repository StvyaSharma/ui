import {
  selectAllKey,
  selectArrow,
  selectClear,
  selectEmpty,
  selectItemIndicator,
  selectItemText,
  selectSearch,
  selectSelectAll,
  selectStatus,
} from "@ui-sdk/core/renderer"
import {
  select as selectPrimitive,
  type ListData,
  type SelectArrowState,
  type SelectClearProps,
  type SelectClearState,
  type SelectContentState,
  type SelectEmptyState,
  type SelectInputState,
  type SelectItemIndicatorProps,
  type SelectItemIndicatorState,
  type SelectItemProps,
  type SelectItemState,
  type SelectItemTextState,
  type SelectOptions,
  type SelectSelectAllState,
  type SelectStatusState,
  type SelectTriggerProps,
  type SelectTriggerState,
  type SelectValueProps,
  type SelectValueState,
} from "@ui-sdk/core/select"
import * as React from "react"
import {
  hasChild,
  learnLabels,
  notLabel,
  NotPlaced,
  Placed,
  usePlaceContent,
  usePlacedContent,
} from "./children"
import { controlRender, useFieldControl } from "./field-context"
import { ListItems, type ListParts } from "./list-items"
import { MatchedText, useListItem } from "./list-parts"
import {
  Connected,
  PopupModal,
  useControllerEntry,
  useFlag,
  useListed,
  useTrigger,
  type PlacementProps,
  type ReaderFocusProps,
} from "./popup"
import { popupContent, useArrowProps, type AnimationProps } from "./popup-parts"
import { mergeRefs } from "./render-element"
import { DataList, listProps } from "./search-popup"
import { inputEvent, type Native } from "./text-control"
import {
  createParts,
  HandleScope,
  renderElement,
  sharesProps,
  useAround,
  useHandle,
  useNearest,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(selectPrimitive, {
  group: "view",
  separator: "view",
})
sharesProps(selectPrimitive, "item")

function useSelect() {
  return useHandle(selectPrimitive)
}

/**
 * The props of `Select`.
 * @experimental
 */
type SelectProps<
  T = string,
  Multiple extends boolean | undefined = false,
> = Omit<
  SelectOptions<T, Multiple>,
  | "autoComplete"
  | "container"
  | "form"
  | "loop"
  | "modal"
  | "presentation"
  | "virtualFocus"
> & { children?: React.ReactNode }

/**
 * Picks one value, or several, from a list in a popup.
 * `T` is inferred from `value`, `defaultValue`, `items` or `onValueChange`, and
 * `multiple` makes the value a list.
 * @experimental
 */
function Select<T = string, Multiple extends boolean | undefined = false>({
  children,
  ...options
}: SelectProps<T, Multiple>) {
  const field = useFieldControl()
  const select = usePrimitive(selectPrimitive, {
    ...(options as SelectOptions<any, any>),
    name: options.name ?? field?.name,
    disabled: options.disabled || field?.disabled,
  })
  useControllerEntry(options.controller, select)
  learnLabels(select.api.internal, children)
  // A data select renders its list, unless the app placed a SelectContent:
  // in the markup, or inside a component of its own.
  const found = hasChild(children, SelectContent)
  const [place, own] = usePlacedContent(!!options.items && !found)
  return (
    <HandleScope handle={select}>
      <Placed value={place}>{children}</Placed>
      {options.items && !found && (
        <NotPlaced own={own}>
          <SelectContent />
        </NotPlaced>
      )}
    </HandleScope>
  )
}

/**
 * A visible label for the select, which names its trigger.
 * @experimental
 */
function SelectLabel(props: PartProps<"text">) {
  const select = useSelect()
  useFlag(select, "labeled")
  return usePart(select, "label", {}, props, "text")
}

/**
 * The button that opens the list, named by the label and with what's selected as its value.
 * @experimental
 */
function SelectTrigger({
  disabled,
  controller,
  render,
  ...props
}: PartProps<"button", SelectTriggerState> & SelectTriggerProps) {
  const field = useFieldControl(props)
  const unconnected = () =>
    renderElement(
      "button",
      { disabled, ...props },
      controlRender(field, "button", render),
      {
        open: false,
        disabled: !!disabled,
        readOnly: false,
        required: false,
        placeholder: true,
      }
    )
  return (
    <Connected
      primitive={selectPrimitive}
      controller={controller}
      fallback={unconnected}
    >
      <TriggerPart
        field={field}
        disabled={disabled}
        render={render}
        {...props}
      />
    </Connected>
  )
}

function TriggerPart({
  field,
  disabled,
  render,
  onPress,
  ref,
  children = <SelectValue />,
  ...props
}: PartProps<"button", SelectTriggerState> &
  SelectTriggerProps & { field: ReturnType<typeof useFieldControl> }) {
  const select = useSelect()
  const trigger = useTrigger(select, onPress)
  const { instance, api } = select
  // The label takes the place of the words inside, so what's selected is its value.
  const selected = React.useSyncExternalStore(instance.subscribe, () =>
    api.internal.selection.labels().join(", ")
  )
  return usePart(
    select,
    "trigger",
    { disabled, named: !!field || props["aria-labelledby"] != null },
    {
      "aria-valuetext": selected || undefined,
      ...props,
      children,
      ref: ref ? mergeRefs(ref, trigger.ref) : trigger.ref,
      onPress: trigger.onPress,
      render: controlRender(field, "button", render),
    },
    "button"
  )
}

const unselected: SelectValueState = {
  value: null,
  label: "",
  labels: [],
  placeholder: true,
}

/**
 * The selected item's label, or the placeholder. Renders it for you when it has no children.
 * @experimental
 */
function SelectValue({
  placeholder,
  maxLabels,
  getMoreLabel,
  children,
  render,
  ...props
}: PartProps<"text", SelectValueState> & SelectValueProps) {
  // A trigger outside its select renders before the select it names has mounted.
  if (!useNearest(selectPrimitive)) {
    return renderElement(
      "text",
      { ...props, children: children ?? placeholder ?? null },
      render,
      unselected
    )
  }
  return (
    <ValuePart
      {...props}
      render={render}
      part={{ placeholder, maxLabels, getMoreLabel }}
    >
      {children}
    </ValuePart>
  )
}

function ValuePart({
  part,
  children,
  ...props
}: PartProps<"text", SelectValueState> & { part: SelectValueProps }) {
  const select = useSelect()
  const content = (state: SelectValueState) =>
    typeof children === "function"
      ? children(state)
      : (children ??
        (state.placeholder
          ? (part.placeholder ?? select.state.placeholder ?? null)
          : state.label))
  return usePart(select, "value", part, { ...props, children: content }, "text")
}

/**
 * The popup that holds the items, positioned against the trigger and at least as wide. Put
 * the items in a `SelectList` when they can outgrow the screen.
 * @experimental
 */
function SelectContent({
  side,
  align = "start",
  sideOffset,
  alignOffset,
  collisionPadding,
  arrowPadding,
  anchor,
  initialFocus,
  finalFocus,
  animation,
  children,
  ...props
}: PartProps<"view", SelectContentState> &
  PlacementProps &
  ReaderFocusProps &
  AnimationProps) {
  usePlaceContent()
  const select = useSelect()
  useFlag(select, "settled")
  const content = React.useRef(null)
  // From the part's state, which subscribes, so items that arrive later render.
  const body = (state: SelectContentState) =>
    typeof children === "function"
      ? children(state)
      : (children ??
        (state.items && select.state.items && (
          <DataList>
            <SelectItems items={state.items} />
          </DataList>
        )))
  const element = usePart(
    select,
    "content",
    {},
    popupContent({ ...props, children: body }, content)
  )
  return (
    <PopupModal
      handle={select}
      element={element}
      content={content}
      onDismiss={(reason, event) => select.api.internal.hide({ reason, event })}
      animation={animation}
      matchWidth
      initialFocus={initialFocus}
      finalFocus={finalFocus}
      placement={{
        side,
        align,
        sideOffset,
        alignOffset,
        collisionPadding,
        arrowPadding,
        anchor,
      }}
    />
  )
}

/**
 * The listbox, which scrolls, when the content holds more than items, like a `SelectInput`. Without children, it renders the select's `items` that match.
 * @experimental
 */
function SelectList({
  children = listItems,
  ...props
}: PartProps<"scroll", SelectContentState>) {
  const select = useSelect()
  select.instance.use(selectSearch)
  useFlag(select, "listed")
  return usePart(
    select,
    "list",
    {},
    { ...listProps, ...props, children },
    "scroll"
  )
}

// From the part's state, so new items re-render the list. Without items it's empty.
const listItems = (state: SelectContentState) => (
  <SelectItems items={state.items} />
)

/**
 * A search field inside `SelectContent` that filters the list. Put the items in a `SelectList`. Name it with `aria-label`.
 * @experimental
 */
function SelectInput({ onChangeText, ...props }: Native<SelectInputState>) {
  const select = useSelect()
  select.instance.use(selectSearch)
  useFlag(select, "searchable")
  const { instance, api } = select
  const query = React.useSyncExternalStore(
    instance.subscribe,
    () => instance.get().query
  )
  return usePart(
    select,
    "input",
    {},
    {
      autoCorrect: false,
      autoCapitalize: "none",
      ...props,
      value: query,
      onChangeText(text) {
        onChangeText?.(text)
        api.internal.setQuery(text, "input-change", inputEvent())
      },
    },
    "input"
  )
}

/**
 * Shown while no item matches the search.
 * @experimental
 */
function SelectEmpty({
  children,
  ...props
}: PartProps<"view", SelectEmptyState>) {
  const select = useSelect()
  select.instance.use(selectEmpty)
  const content = (state: SelectEmptyState) =>
    typeof children === "function"
      ? children(state)
      : state.empty
        ? children
        : null
  return usePart(select, "empty", {}, { ...props, children: content })
}

/**
 * Loading and result counts. Its content is yours, usually a function of its state.
 * @experimental
 */
function SelectStatus(props: PartProps<"view", SelectStatusState>) {
  const select = useSelect()
  select.instance.use(selectStatus)
  return usePart(select, "status", {}, props)
}

/**
 * An option. Pressing it selects it, or toggles it with `multiple`.
 * @experimental
 */
function SelectItem<T = string>({
  value,
  label,
  disabled,
  ...props
}: PartProps<"button", SelectItemState> &
  Omit<SelectItemProps<T>, "group" | "index">) {
  const select = useSelect()
  const group = useAround(selectPrimitive, "group")?.id as string | undefined
  const ref = useListItem(select, { value, label, disabled, group }, props)
  return usePart(
    select,
    "item",
    {
      id: select.api.internal.keyOf(value),
      value,
      label,
      disabled,
      group,
    } as SelectItemProps,
    { ...props, ref },
    "button"
  )
}

/**
 * The item's text, with the part the search matched in bold. Without string content, it shows the item's label.
 * @experimental
 */
function SelectItemText({
  children,
  ...props
}: PartProps<"text", SelectItemTextState>) {
  const select = useSelect()
  select.instance.use(selectItemText)
  const item = useAround(selectPrimitive, "item")
  if (!item) {
    throw new Error("<SelectItemText> must be used inside <SelectItem>.")
  }
  const label = (item.label ?? item.value) as string
  const text = typeof children === "string" ? children : label
  const content =
    typeof children === "function"
      ? children
      : ({ segments }: SelectItemTextState) => (
          <MatchedText segments={segments} />
        )
  return usePart(
    select,
    "item-text",
    { id: item.value as string, text },
    { ...props, children: content },
    "text"
  )
}

/**
 * An option that selects every item that matches, with `multiple`: in its group inside a `SelectGroup`, or in the whole list.
 * @experimental
 */
function SelectSelectAll(props: PartProps<"button", SelectSelectAllState>) {
  const select = useSelect()
  select.instance.use(selectSelectAll)
  const id = selectAllKey(
    useAround(selectPrimitive, "group")?.id as string | undefined
  )
  return usePart(select, "select-all", { id }, props, "button")
}

/**
 * The check inside a selected item. Rendered while it's selected, or always with `keepMounted`.
 * @experimental
 */
const SelectItemIndicator = /* @__PURE__ */ notLabel(
  function SelectItemIndicator({
    keepMounted,
    ...props
  }: PartProps<"view", SelectItemIndicatorState> & SelectItemIndicatorProps) {
    const select = useSelect()
    select.instance.use(selectItemIndicator)
    const item = useAround(selectPrimitive, "item")
    if (!item) {
      throw new Error("<SelectItemIndicator> must be used inside <SelectItem>.")
    }
    const id = React.useId()
    return usePart(
      select,
      "item-indicator",
      { id, item: item.value as string | undefined, keepMounted },
      props
    )
  }
)

/**
 * A group of items, named by its `SelectGroupLabel`, and hidden while none of its items shows.
 * @experimental
 */
const SelectGroup = parts.Group

/**
 * The group's heading, which names the group.
 * @experimental
 */
function SelectGroupLabel(props: PartProps<"text">) {
  const select = useSelect()
  const group = useAround(selectPrimitive, "group")?.id as string
  useListed(select, "groupLabels", group)
  return usePart(select, "group-label", { group }, props, "text")
}

/**
 * A line between items or groups, hidden from screen readers.
 * @experimental
 */
const SelectSeparator = parts.Separator

/**
 * A button that selects nothing. Shown while something is selected, or always with `keepMounted`.
 * @experimental
 */
function SelectClear({
  keepMounted,
  ...props
}: PartProps<"button", SelectClearState> & SelectClearProps) {
  const select = useSelect()
  select.instance.use(selectClear)
  return usePart(select, "clear", { keepMounted }, props, "button")
}

/**
 * An arrow on the popup's edge that points at the trigger. Draw it pointing up: it turns with the side.
 * @experimental
 */
function SelectArrow(props: PartProps<"view", SelectArrowState>) {
  const select = useSelect()
  select.instance.use(selectArrow)
  return usePart(select, "arrow", {}, useArrowProps(props))
}

/**
 * Renders data items. Used by data selects, and available for custom layouts.
 * @experimental
 */
function SelectItems({ items }: { items: ListData<unknown> }) {
  const select = useSelect()
  return (
    <ListItems
      items={items}
      parts={listParts}
      keyOf={select.api.internal.keyOf}
    />
  )
}

const listParts: ListParts = {
  Item: SelectItem,
  Group: SelectGroup,
  GroupLabel: SelectGroupLabel,
  Separator: SelectSeparator,
}

export { createSelectController } from "@ui-sdk/core/select"
// Core's `SelectValue` type ends in `Data` here, since the component has its name.
export type {
  ListAnnouncement,
  ListData,
  ListFilter,
  ListGroup,
  ListHighlightDetails,
  ListItem,
  ListSeparator,
  MatchSegment,
  SelectApi,
  SelectArrowState,
  SelectChangeOptions,
  SelectClearProps,
  SelectClearState,
  SelectContentState,
  SelectController,
  SelectDismissReason,
  SelectEmptyState,
  SelectInputState,
  SelectItemIndicatorProps,
  SelectItemIndicatorState,
  SelectItemProps,
  SelectItemState,
  SelectItemTextState,
  SelectOpenChangeReason,
  SelectOptions,
  SelectPrimitive,
  SelectQueryChangeReason,
  SelectSelectAllState,
  SelectStatusState,
  SelectTriggerProps,
  SelectTriggerState,
  SelectValue as SelectValueData,
  SelectValueChangeReason,
  SelectValueProps,
  SelectValueState,
} from "@ui-sdk/core/select"

export {
  Select,
  SelectArrow,
  SelectClear,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectGroupLabel,
  SelectInput,
  SelectItem,
  SelectItemIndicator,
  SelectItems,
  SelectItemText,
  SelectLabel,
  SelectList,
  type SelectProps,
  SelectSelectAll,
  SelectSeparator,
  SelectStatus,
  SelectTrigger,
  SelectValue,
}
