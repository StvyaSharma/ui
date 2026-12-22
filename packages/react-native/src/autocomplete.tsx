import {
  autocomplete as autocompletePrimitive,
  type AutocompleteContentState,
  type AutocompleteEmptyState,
  type AutocompleteInputState,
  type AutocompleteItemProps,
  type AutocompleteItemState,
  type AutocompleteItemTextState,
  type AutocompleteOptions,
  type AutocompleteTriggerState,
  type ListData,
} from "@ui-sdk/core/autocomplete"
import * as React from "react"
import {
  hasChild,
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
  useAround,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(autocompletePrimitive, {
  clear: "button",
  group: "view",
  separator: "view",
  status: "view",
})

function useAutocomplete() {
  return useHandle(autocompletePrimitive)
}

/**
 * The props of `Autocomplete`.
 * @experimental
 */
type AutocompleteProps = Omit<
  AutocompleteOptions,
  | "container"
  | "form"
  | "inlineComplete"
  | "loop"
  | "modal"
  | "openOnFocus"
  | "presentation"
> & { children?: React.ReactNode }

/**
 * A text field that suggests as you type. The text is the value. Pressing the field opens the suggestions over
 * it, with the field on top. Renders no element of its own.
 * @experimental
 */
function Autocomplete({ children, ...options }: AutocompleteProps) {
  const field = useFieldControl()
  const autocomplete = usePrimitive(autocompletePrimitive, {
    ...options,
    name: options.name ?? field?.name,
    disabled: options.disabled || field?.disabled,
  })
  useControllerEntry(options.controller, autocomplete)
  // A data autocomplete renders its list, unless the app placed an
  // AutocompleteContent: in the markup, or inside a component of its own.
  const found = hasChild(children, AutocompleteContent)
  const [place, own] = usePlacedContent(!!options.items && !found)
  return (
    <HandleScope handle={autocomplete}>
      <SearchScope>
        <Placed value={place}>{children}</Placed>
        {options.items && !found && (
          <NotPlaced own={own}>
            <AutocompleteContent />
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
function AutocompleteLabel(props: PartProps<"text">) {
  const autocomplete = useAutocomplete()
  useFlag(autocomplete, "labeled")
  return usePart(autocomplete, "label", {}, props, "text")
}

/**
 * The text field. The keyboard's return key calls the autocomplete's `onSubmit`.
 * @experimental
 */
function AutocompleteInput(props: Native<AutocompleteInputState>) {
  const autocomplete = useAutocomplete()
  const { instance, api } = autocomplete
  const text = React.useSyncExternalStore(
    instance.subscribe,
    () => instance.get().value
  )
  return (
    <SearchField
      handle={autocomplete}
      text={text}
      onType={(value, event) =>
        // Core reads what was typed off the element, and only its value here.
        api.internal.typed({ value } as HTMLInputElement, event)
      }
      props={props}
    />
  )
}

/**
 * A button that opens and closes the suggestions.
 * @experimental
 */
function AutocompleteTrigger({
  onPress,
  ref,
  ...props
}: PartProps<"button", AutocompleteTriggerState>) {
  const autocomplete = useAutocomplete()
  const trigger = useTrigger(autocomplete, onPress)
  return usePart(
    autocomplete,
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
 * A button that empties the field. Shown while there's text to clear. Name it with `aria-label`.
 * @experimental
 */
const AutocompleteClear = parts.Clear

/**
 * The popup that holds the suggestions. It opens over the field, at least as wide.
 * @experimental
 */
function AutocompleteContent({
  children,
  ...props
}: PartProps<"view", AutocompleteContentState> &
  PlacementProps &
  ReaderFocusProps &
  AnimationProps) {
  usePlaceContent()
  const autocomplete = useAutocomplete()
  // From the part's state, which subscribes, so items that arrive later render.
  const body = (state: AutocompleteContentState) =>
    typeof children === "function"
      ? children(state)
      : (children ??
        (state.items && autocomplete.state.items && <AutocompleteList />))
  return (
    <SearchContent handle={autocomplete} props={props}>
      {body}
    </SearchContent>
  )
}

/**
 * The listbox, which scrolls. Without children, it renders the autocomplete's `items` that match.
 * @experimental
 */
function AutocompleteList({
  children = listItems,
  ...props
}: PartProps<"scroll", AutocompleteContentState>) {
  const autocomplete = useAutocomplete()
  useFlag(autocomplete, "listed")
  return usePart(
    autocomplete,
    "list",
    {},
    { ...listProps, ...props, children },
    "scroll"
  )
}

// From the part's state, so new items re-render the list. Without items it's empty.
const listItems = (state: AutocompleteContentState) => (
  <AutocompleteItems items={state.items} />
)

/**
 * A suggestion. Choosing it fills the field in with its text.
 * @experimental
 */
function AutocompleteItem({
  value,
  label,
  keywords,
  disabled,
  ...props
}: PartProps<"button", AutocompleteItemState> &
  Omit<AutocompleteItemProps, "group" | "index">) {
  const autocomplete = useAutocomplete()
  const group = useAround(autocompletePrimitive, "group")?.id as
    string | undefined
  const item = { value, label, keywords, disabled, group }
  const ref = useListItem(autocomplete, item, props)
  return usePart(
    autocomplete,
    "item",
    { id: value, ...item } as AutocompleteItemProps,
    { ...props, ref },
    "button"
  )
}

/**
 * The suggestion's text, with the part the field's text matched in bold. Without string content, it shows the
 * suggestion's label.
 * @experimental
 */
function AutocompleteItemText({
  children,
  ...props
}: PartProps<"text", AutocompleteItemTextState>) {
  const item = useAround(autocompletePrimitive, "item")
  if (!item) {
    throw new Error(
      "<AutocompleteItemText> must be used inside <AutocompleteItem>."
    )
  }
  const label = (item.label ?? item.value) as string
  const text = typeof children === "string" ? children : label
  const content =
    typeof children === "function"
      ? children
      : ({ segments }: AutocompleteItemTextState) => (
          <MatchedText segments={segments} />
        )
  return usePart(
    autocompletePrimitive,
    "item-text",
    { id: item.value as string, text },
    { ...props, children: content },
    "text"
  )
}

/**
 * A group of items, named by its `AutocompleteGroupLabel`, and hidden while none of its items shows.
 * @experimental
 */
const AutocompleteGroup = parts.Group

/**
 * The group's heading, which names the group.
 * @experimental
 */
function AutocompleteGroupLabel(props: PartProps<"text">) {
  const autocomplete = useAutocomplete()
  const group = useAround(autocompletePrimitive, "group")?.id as string
  useListed(autocomplete, "groupLabels", group)
  return usePart(autocomplete, "group-label", { group }, props, "text")
}

/**
 * A line between items or groups, hidden from screen readers.
 * @experimental
 */
const AutocompleteSeparator = parts.Separator

/**
 * Shown while no suggestion matches.
 * @experimental
 */
function AutocompleteEmpty({
  children,
  ...props
}: PartProps<"view", AutocompleteEmptyState>) {
  const content = (state: AutocompleteEmptyState) =>
    typeof children === "function"
      ? children(state)
      : state.empty
        ? children
        : null
  return usePart(
    autocompletePrimitive,
    "empty",
    {},
    { ...props, children: content }
  )
}

/**
 * Loading and result counts. Its content is yours, usually a function of its state.
 * @experimental
 */
const AutocompleteStatus = parts.Status

/**
 * Renders data suggestions. Used by data autocompletes, and available for custom layouts.
 * @experimental
 */
function AutocompleteItems({ items }: { items: ListData<string> }) {
  return <ListItems items={items} parts={listParts} keyOf={String} />
}

const listParts: ListParts = {
  Item: AutocompleteItem,
  Group: AutocompleteGroup,
  GroupLabel: AutocompleteGroupLabel,
  Separator: AutocompleteSeparator,
}

export { createAutocompleteController } from "@ui-sdk/core/autocomplete"
export type {
  AutocompleteApi,
  AutocompleteChangeOptions,
  AutocompleteClearProps,
  AutocompleteClearState,
  AutocompleteContentState,
  AutocompleteController,
  AutocompleteDismissReason,
  AutocompleteEmptyState,
  AutocompleteInputState,
  AutocompleteItemProps,
  AutocompleteItemState,
  AutocompleteItemTextState,
  AutocompleteOpenChangeReason,
  AutocompleteOptions,
  AutocompletePrimitive,
  AutocompleteStatusState,
  AutocompleteSubmitDetails,
  AutocompleteTriggerState,
  AutocompleteValueChangeDetails,
  AutocompleteValueChangeReason,
  ListAnnouncement,
  ListData,
  ListFilter,
  ListGroup,
  ListHighlightDetails,
  ListItem,
  ListSeparator,
  MatchSegment,
  SearchFilter,
} from "@ui-sdk/core/autocomplete"

export {
  Autocomplete,
  AutocompleteClear,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItems,
  AutocompleteItemText,
  AutocompleteLabel,
  AutocompleteList,
  type AutocompleteProps,
  AutocompleteSeparator,
  AutocompleteStatus,
  AutocompleteTrigger,
}
