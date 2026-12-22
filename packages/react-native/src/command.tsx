import {
  command as commandPrimitive,
  type CommandData,
  type CommandEmptyState,
  type CommandInputState,
  type CommandItemProps,
  type CommandItemState,
  type CommandItemTextState,
  type CommandListState,
  type CommandOptions,
  type CommandPageProps,
  type CommandState,
} from "@ui-sdk/core/command"
import * as React from "react"
import { createContext } from "./contexts"
import {
  hasChild,
  NotPlaced,
  Placed,
  usePlaceContent,
  usePlacedContent,
} from "./children"
import { MatchedText, useListItem } from "./list-parts"
import { useControllerEntry, useFlag, useListed } from "./popup"
import { keyEvent } from "./press-event"
import { listProps } from "./search-popup"
import { inputEvent, type Native } from "./text-control"
import {
  createParts,
  useAround,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(commandPrimitive, {
  group: "view",
  separator: "view",
  status: "view",
})

// The page parts sit on: `null` for the first page, undefined outside any page.
const PageContext = createContext<string | null | undefined>(undefined)

function useCommand() {
  return useHandle(commandPrimitive)
}

/**
 * The props of `Command`.
 * @experimental
 */
type CommandProps = Omit<CommandOptions, "loop"> &
  PartProps<"view", CommandState>

/**
 * A search field over a list of commands to run. Put it in a `Dialog` or a `Drawer` for a command menu.
 * @experimental
 */
function Command({
  value,
  defaultValue,
  onValueChange,
  query,
  defaultQuery,
  onQueryChange,
  pages,
  defaultPages,
  onPagesChange,
  onAction,
  pendingAnnouncement,
  items,
  emptyItems,
  filter,
  autoHighlight,
  status,
  onLoadMore,
  announcement,
  controller,
  debug,
  children,
  ...props
}: CommandProps) {
  const command = usePrimitive(commandPrimitive, {
    value,
    defaultValue,
    onValueChange,
    query,
    defaultQuery,
    onQueryChange,
    pages,
    defaultPages,
    onPagesChange,
    onAction,
    pendingAnnouncement,
    items,
    emptyItems,
    filter,
    autoHighlight,
    status,
    onLoadMore,
    announcement,
    controller,
    debug,
  })
  useControllerEntry(controller, command)
  // A data command renders its list, unless the app placed a CommandList: in
  // the markup, or inside a component of its own.
  const found =
    typeof children !== "function" && hasChild(children, CommandList)
  const [place, own] = usePlacedContent(
    typeof children !== "function" && !!items && !found
  )
  const content = (state: CommandState) =>
    typeof children === "function" ? (
      <Placed value={place}>{children(state)}</Placed>
    ) : (
      <>
        <Placed value={place}>{children}</Placed>
        {items && !found && (
          <NotPlaced own={own}>
            <CommandList />
          </NotPlaced>
        )}
      </>
    )
  return usePart(command, "root", {}, { ...props, children: content })
}

/**
 * The search field. The keyboard's return key runs the highlighted command. Name it with `aria-label`.
 * @experimental
 */
function CommandInput({
  onChangeText,
  onSubmitEditing,
  ...props
}: Native<CommandInputState>) {
  const command = useCommand()
  const { instance, api } = command
  const text = React.useSyncExternalStore(
    instance.subscribe,
    () => instance.get().query
  )
  const [, putBack] = React.useReducer((count: number) => count + 1, 0)
  return usePart(
    command,
    "input",
    {},
    {
      autoCapitalize: "none",
      autoCorrect: false,
      submitBehavior: "submit",
      ...props,
      value: text,
      onChangeText(value) {
        onChangeText?.(value)
        // Core reads what was typed off the element, and only its value here.
        api.internal.typed({ value } as HTMLInputElement, inputEvent())
        putBack()
      },
      onSubmitEditing(event) {
        onSubmitEditing?.(event)
        api.internal.onInputKeyDown(keyEvent("Enter"))
      },
    },
    "input"
  )
}

/**
 * The list of commands, which scrolls. Without children, it renders the command's `items` that match.
 * @experimental
 */
function CommandList({
  children,
  ...props
}: PartProps<"scroll", CommandListState>) {
  usePlaceContent()
  const command = useCommand()
  useFlag(command, "listed")
  useFlag(command, "settled")
  const content = (state: CommandListState) =>
    typeof children === "function"
      ? children(state)
      : (children ??
        (command.state.items ? <CommandItems items={state.items} /> : null))
  return usePart(
    command,
    "list",
    {},
    { ...listProps, ...props, children: content },
    "scroll"
  )
}

/**
 * A command. Pressing it calls its `onSelect`, then the root's `onAction`, or opens its `page`.
 * @experimental
 */
function CommandItem({
  value,
  label,
  keywords,
  disabled,
  page,
  onSelect,
  ...props
}: PartProps<"button", CommandItemState> &
  Omit<CommandItemProps, "index" | "shortcut">) {
  const command = useCommand()
  const generated = React.useId()
  const group = useAround(commandPrimitive, "group")?.id as string | undefined
  const inPage = React.useContext(PageContext)
  const key = value ?? generated
  const item = {
    value: key,
    label,
    keywords,
    disabled,
    page,
    onSelect,
    group,
    inPage,
  }
  const ref = useListItem(command, item, props)
  return usePart(
    command,
    "item",
    { id: key, ...item },
    { ...props, ref },
    "button"
  )
}

/**
 * The command's text, with the part the search matched in bold. Without string content, it shows the command's label.
 * @experimental
 */
function CommandItemText({
  children,
  ...props
}: PartProps<"text", CommandItemTextState>) {
  const item = useAround(commandPrimitive, "item")
  if (!item) {
    throw new Error("<CommandItemText> must be used inside <CommandItem>.")
  }
  const label = (item.label ?? item.value) as string
  const text = typeof children === "string" ? children : label
  const content =
    typeof children === "function"
      ? children
      : ({ segments }: CommandItemTextState) => (
          <MatchedText segments={segments} />
        )
  return usePart(
    commandPrimitive,
    "item-text",
    { id: item.value as string, text },
    { ...props, children: content },
    "text"
  )
}

/**
 * Commands of one page, shown while that page is on top. Without a `value`, the first page. Renders no element of its own.
 * @experimental
 */
function CommandPage({
  value,
  children,
}: CommandPageProps & { children?: React.ReactNode }) {
  // Its presence, without an element.
  const page = () => (
    <PageContext.Provider value={value ?? null}>
      {children}
    </PageContext.Provider>
  )
  return usePart(commandPrimitive, "page", { value }, { render: page })
}

/**
 * A group of commands, named by its `CommandGroupLabel`, and hidden while none of its commands shows.
 * @experimental
 */
const CommandGroup = parts.Group

/**
 * The group's heading, which names the group.
 * @experimental
 */
function CommandGroupLabel(props: PartProps<"text">) {
  const command = useCommand()
  const group = useAround(commandPrimitive, "group")?.id as string
  useListed(command, "groupLabels", group)
  return usePart(command, "group-label", { group }, props, "text")
}

/**
 * A line between commands or groups, hidden from screen readers.
 * @experimental
 */
const CommandSeparator = parts.Separator

/**
 * Shown while no command matches.
 * @experimental
 */
function CommandEmpty({
  children,
  ...props
}: PartProps<"view", CommandEmptyState>) {
  const content = (state: CommandEmptyState) =>
    typeof children === "function"
      ? children(state)
      : state.empty
        ? children
        : null
  return usePart(commandPrimitive, "empty", {}, { ...props, children: content })
}

/**
 * Loading and result counts. Its content is yours, usually a function of its state.
 * @experimental
 */
const CommandStatus = parts.Status

/**
 * Renders data commands. Used by data command menus, and available for custom layouts.
 * @experimental
 */
function CommandItems({ items }: { items: CommandData }) {
  return (
    <>
      {items.map((entry, index) => {
        if (typeof entry === "string") {
          return (
            <CommandItem key={entry} value={entry}>
              {entry}
            </CommandItem>
          )
        }
        if ("type" in entry && entry.type === "separator") {
          return <CommandSeparator key={`separator-${index}`} />
        }
        if ("type" in entry && entry.type === "group") {
          return (
            <CommandGroup key={`group-${entry.label ?? index}`}>
              {entry.label && (
                <CommandGroupLabel>{entry.label}</CommandGroupLabel>
              )}
              <CommandItems items={entry.items} />
            </CommandGroup>
          )
        }
        return (
          <CommandItem
            key={entry.value}
            value={entry.value}
            label={entry.label}
            keywords={entry.keywords}
            disabled={entry.disabled}
          >
            {entry.label}
          </CommandItem>
        )
      })}
    </>
  )
}

export { createCommandController } from "@ui-sdk/core/command"
export type {
  CommandActionDetails,
  CommandApi,
  CommandChangeOptions,
  CommandController,
  CommandData,
  CommandDataGroup,
  CommandDataItem,
  CommandEmptyState,
  CommandInputState,
  CommandItemProps,
  CommandItemState,
  CommandItemTextState,
  CommandListState,
  CommandOptions,
  CommandPageProps,
  CommandPagesChangeReason,
  CommandPrimitive,
  CommandQueryChangeReason,
  CommandState,
  CommandStatusState,
  CommandValueChangeDetails,
  CommandValueChangeReason,
  ListAnnouncement,
  ListFilter,
  ListSeparator,
  MatchSegment,
  SearchFilter,
} from "@ui-sdk/core/command"

export {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItems,
  CommandItemText,
  CommandList,
  CommandPage,
  type CommandProps,
  CommandSeparator,
  CommandStatus,
}
