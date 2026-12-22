import {
  menu as menuPrimitive,
  type MenuArrowState,
  type MenuCheckboxItemProps,
  type MenuCheckboxItemState,
  type MenuContentState,
  type MenuContextTriggerProps,
  type MenuContextTriggerState,
  type MenuData,
  type MenuDataItem,
  type MenuItemIndicatorProps,
  type MenuItemIndicatorState,
  type MenuItemProps,
  type MenuItemState,
  type MenuOptions,
  type MenuRadioGroupProps,
  type MenuRadioGroupState,
  type MenuRadioItemProps,
  type MenuRadioItemState,
  type MenuSubTriggerProps,
  type MenuTriggerProps,
  type MenuTriggerState,
} from "@ui-sdk/core/menu"
import {
  menuArrow,
  menuCheckable,
  menuContextTrigger,
} from "@ui-sdk/core/renderer"
import * as React from "react"
import { createContext } from "./contexts"
import {
  hasChild,
  NotPlaced,
  Placed,
  usePlaceContent,
  usePlacedContent,
} from "./children"
import {
  anchorAt,
  Connected,
  PopupModal,
  useControllerEntry,
  useListed,
  useTrigger,
  type PlacementProps,
  type ReaderFocusProps,
} from "./popup"
import {
  popupContent,
  popupTrigger,
  useArrowProps,
  type AnimationProps,
} from "./popup-parts"
import { pressEvent } from "./press-event"
import { mergeRefs } from "./render-element"
import {
  createParts,
  HandleScope,
  renderElement,
  sharesProps,
  useAround,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(menuPrimitive, {
  shortcut: "text",
  separator: "view",
})
// Radio items take their group's name, and read its value as it renders.
sharesProps(menuPrimitive, "radio-group")

const GroupContext = createContext<string | null>(null)
// The checkbox or radio item an indicator belongs to.
const ItemContext = createContext<{
  item: "checkbox-item" | "radio-item"
  itemKey: string
  group?: string
} | null>(null)

function useMenu() {
  return useHandle(menuPrimitive)
}

// The name of the radio group around the part rendering, in this menu.
function useRadioGroup() {
  return useAround(menuPrimitive, "radio-group")?.name as string | undefined
}

// Element props that mean something else on a menu part.
type Clashing =
  "value" | "defaultValue" | "onChange" | "onSelect" | "defaultChecked"

/**
 * The props of `Menu`.
 * @experimental
 */
type MenuProps = Omit<
  MenuOptions,
  "container" | "delay" | "itemShortcuts" | "loop" | "modal" | "presentation"
> & { children?: React.ReactNode }

/**
 * A list of actions and options, opened from a button or a long press. Put its trigger and content inside.
 * @experimental
 */
function Menu({ children, items, ...options }: MenuProps) {
  const menu = usePrimitive(menuPrimitive, { items, ...options })
  useControllerEntry(options.controller, menu)
  // A data menu renders its content, unless the app placed a MenuContent: in
  // the markup, or inside a component of its own.
  const found = !!items && hasChild(children, MenuContent)
  const [place, own] = usePlacedContent(!!items && !found)
  return (
    <HandleScope handle={menu}>
      <Placed value={place}>{children}</Placed>
      {items && !found && (
        <NotPlaced own={own}>
          <MenuContent>
            <MenuItems items={items} />
          </MenuContent>
        </NotPlaced>
      )}
    </HandleScope>
  )
}

/**
 * The button that opens the menu. A trigger outside the menu connects through `controller`.
 * @experimental
 */
const MenuTrigger = popupTrigger(menuPrimitive) as React.FC<
  Omit<PartProps<"button", MenuTriggerState>, Clashing> &
    Omit<MenuTriggerProps, "shortcut">
>

/**
 * An area that opens the menu where it's long pressed. Give the same actions
 * another way too, like a button, since few people try a long press.
 * @experimental
 */
function MenuContextTrigger({
  controller,
  ...props
}: PartProps<"button", MenuContextTriggerState> & MenuContextTriggerProps) {
  const { disabled, payload: _, render, ...rest } = props
  const unconnected = () =>
    renderElement("button", rest, render, { open: false, disabled: !!disabled })
  return (
    <Connected
      primitive={menuPrimitive}
      controller={controller}
      fallback={unconnected}
    >
      <ContextTriggerPart {...props} />
    </Connected>
  )
}

function ContextTriggerPart({
  disabled,
  payload,
  onLongPress,
  ...props
}: PartProps<"button", MenuContextTriggerState> & MenuContextTriggerProps) {
  const menu = useMenu()
  menu.instance.use(menuContextTrigger)
  const id = React.useId()
  return usePart(
    menu,
    "context-trigger",
    { id, disabled, payload },
    {
      ...props,
      onLongPress(event) {
        onLongPress?.(event)
        if (disabled) {
          return
        }
        const { pageX: x, pageY: y } = event.nativeEvent
        anchorAt(menu, x, y, event.currentTarget)
        menu.api.internal.contextOpen(
          { x, y },
          { event: pressEvent(event), by: "touch", key: id, payload }
        )
      },
    },
    "button"
  )
}

/**
 * The popup that holds the items, positioned against the trigger that opened it.
 * @experimental
 */
function MenuContent<Payload = unknown>({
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
  ...props
}: PartProps<"view", MenuContentState<Payload>> &
  PlacementProps &
  ReaderFocusProps &
  AnimationProps) {
  usePlaceContent()
  const menu = useMenu()
  const content = React.useRef(null)
  const { nested } = menu.state
  const element = usePart(menu, "content", {}, popupContent(props, content))
  return (
    <PopupModal
      handle={menu}
      element={element}
      content={content}
      // A press outside a submenu closes every menu, as it does on the web.
      onDismiss={(reason, event) =>
        (reason === "outside-press" ? menu.api.root() : menu.api).hide({
          reason,
          event,
        })
      }
      animation={animation}
      initialFocus={initialFocus}
      finalFocus={finalFocus}
      placement={{
        side: side ?? (nested ? "inline-end" : "bottom"),
        align,
        sideOffset: sideOffset ?? (nested ? 0 : 4),
        alignOffset,
        collisionPadding,
        arrowPadding,
        anchor,
      }}
    />
  )
}

/**
 * An action. Pressing it runs its `onSelect` and closes the menu, unless `closeOnSelect` is false.
 * @experimental
 */
function MenuItem({
  value,
  label,
  disabled,
  closeOnSelect,
  destructive,
  onSelect,
  ...props
}: Omit<PartProps<"button", MenuItemState>, Clashing> &
  Omit<MenuItemProps, "shortcut">) {
  const menu = useMenu()
  const id = React.useId()
  const item = {
    id,
    value,
    label,
    disabled,
    closeOnSelect,
    destructive,
    onSelect,
  }
  return usePart(menu, "item", item, props, "button")
}

/**
 * An item that checks and unchecks an option.
 * @experimental
 */
function MenuCheckboxItem({
  value,
  label,
  disabled,
  checked,
  defaultChecked,
  onCheckedChange,
  closeOnSelect,
  render,
  ...props
}: Omit<PartProps<"button", MenuCheckboxItemState>, Clashing> &
  MenuCheckboxItemProps) {
  const menu = useMenu()
  menu.instance.use(menuCheckable)
  const item = {
    value,
    label,
    disabled,
    checked,
    defaultChecked,
    onCheckedChange,
    closeOnSelect,
  }
  const indicator = React.useMemo(
    () => ({ item: "checkbox-item" as const, itemKey: value }),
    [value]
  )
  return (
    <ItemContext.Provider value={indicator}>
      {usePart(menu, "checkbox-item", item, { ...props, render }, "button")}
    </ItemContext.Provider>
  )
}

/**
 * Radio items that share one value. `T` is inferred from `value`, `defaultValue` or `onValueChange`.
 * @experimental
 */
function MenuRadioGroup<T extends string = string>({
  name,
  value,
  defaultValue,
  onValueChange,
  render,
  ...props
}: Omit<PartProps<"view", MenuRadioGroupState>, Clashing> &
  MenuRadioGroupProps<T>) {
  const menu = useMenu()
  menu.instance.use(menuCheckable)
  const generated = React.useId()
  const group = name ?? generated
  const part = {
    id: group,
    name: group,
    unnamed: name === undefined,
    value,
    defaultValue,
    onValueChange: onValueChange as MenuRadioGroupProps["onValueChange"],
  }
  return usePart(menu, "radio-group", part, { ...props, render })
}

/**
 * An item in a `MenuRadioGroup`. Pressing it checks its value.
 * @experimental
 */
function MenuRadioItem({
  value,
  label,
  disabled,
  closeOnSelect,
  render,
  ...props
}: Omit<PartProps<"button", MenuRadioItemState>, Clashing> &
  MenuRadioItemProps) {
  const menu = useMenu()
  menu.instance.use(menuCheckable)
  const group = useRadioGroup()
  const item = { group: group ?? "", value, label, disabled, closeOnSelect }
  const indicator = React.useMemo(
    () => ({ item: "radio-item" as const, itemKey: value, group: group ?? "" }),
    [value, group]
  )
  if (!group) {
    throw new Error("<MenuRadioItem> must be used inside <MenuRadioGroup>.")
  }
  return (
    <ItemContext.Provider value={indicator}>
      {usePart(menu, "radio-item", item, { ...props, render }, "button")}
    </ItemContext.Provider>
  )
}

/**
 * The check or dot inside a checkbox or radio item. Rendered while the item is checked, or always with `keepMounted`.
 * @experimental
 */
function MenuItemIndicator({
  keepMounted,
  render,
  ...props
}: PartProps<"view", MenuItemIndicatorState> & MenuItemIndicatorProps) {
  const menu = useMenu()
  menu.instance.use(menuCheckable)
  const id = React.useId()
  const item = React.useContext(ItemContext)
  if (!item) {
    throw new Error(
      "<MenuItemIndicator> must be used inside a checkbox or radio item."
    )
  }
  const indicator = { id, ...item, keepMounted }
  return usePart(
    menu,
    "item-indicator",
    indicator,
    { ...props, render },
    "view"
  )
}

/**
 * An arrow on the content's edge that points at the trigger. Draw it pointing up: it turns with the side.
 * @experimental
 */
function MenuArrow(props: PartProps<"view", MenuArrowState>) {
  const menu = useMenu()
  menu.instance.use(menuArrow)
  return usePart(menu, "arrow", {}, useArrowProps(props))
}

/**
 * A group of items, named by its `MenuGroupLabel`.
 * @experimental
 */
function MenuGroup(props: PartProps<"view">) {
  const id = React.useId()
  // It's named by its label once the label is in the page.
  return (
    <GroupContext.Provider value={id}>
      {usePart(useMenu(), "group", { id }, props)}
    </GroupContext.Provider>
  )
}

/**
 * The group's heading, which names the group.
 * @experimental
 */
function MenuGroupLabel({ render, ...props }: PartProps<"text">) {
  const menu = useMenu()
  const radioGroup = useRadioGroup()
  const plainGroup = React.useContext(GroupContext)
  const group = radioGroup ?? plainGroup
  if (!group) {
    throw new Error(
      "<MenuGroupLabel> must be used inside <MenuGroup> or <MenuRadioGroup>."
    )
  }
  useListed(menu, "groupLabels", group)
  return usePart(
    menu,
    "group-label",
    { id: group, group },
    { ...props, render },
    "text"
  )
}

/**
 * A line between items or groups.
 * @experimental
 */
const MenuSeparator = parts.Separator

/**
 * The props of `MenuSub`.
 * @experimental
 */
type MenuSubProps = Pick<
  MenuOptions,
  | "open"
  | "defaultOpen"
  | "onOpenChange"
  | "onOpenChangeComplete"
  | "controller"
  | "debug"
> & { children?: React.ReactNode }

/**
 * A submenu. Put its `MenuSubTrigger` and `MenuSubContent` inside, in a menu's content.
 * @experimental
 */
function MenuSub({ children, ...options }: MenuSubProps) {
  const parent = useMenu()
  const menu = usePrimitive(menuPrimitive, { ...options, parent: parent.api })
  return <HandleScope handle={menu}>{children}</HandleScope>
}

/**
 * The item that opens its submenu.
 * @experimental
 */
function MenuSubTrigger({
  disabled,
  onPress,
  ...props
}: Omit<PartProps<"button", MenuTriggerState>, Clashing> &
  MenuSubTriggerProps) {
  const menu = useMenu()
  const trigger = useTrigger(menu, onPress)
  return usePart(
    menu,
    "trigger",
    { disabled },
    {
      ...props,
      ref: props.ref ? mergeRefs(props.ref, trigger.ref) : trigger.ref,
      onPress: trigger.onPress,
    },
    "button"
  )
}

/**
 * The submenu's popup, positioned beside its trigger.
 * @experimental
 */
const MenuSubContent = MenuContent

/**
 * Renders a data menu's items as bare parts. Used by `<Menu items>` when you place no `MenuContent`
 * of your own, and available for custom layouts.
 * @experimental
 */
function MenuItems({ items }: { items: MenuData }) {
  return items.map((entry, index) => {
    const item: MenuDataItem =
      typeof entry === "string" ? { value: entry, label: entry } : entry
    switch (item.type) {
      case undefined:
      case "item":
        return (
          <MenuItem
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            closeOnSelect={item.closeOnSelect}
            destructive={item.destructive}
          >
            {item.label}
          </MenuItem>
        )
      case "separator":
        return <MenuSeparator key={`separator-${index}`} />
      case "group":
        return (
          <MenuGroup key={`group-${index}`}>
            {item.label && <MenuGroupLabel>{item.label}</MenuGroupLabel>}
            <MenuItems items={item.items} />
          </MenuGroup>
        )
      case "checkbox":
        return (
          <MenuCheckboxItem
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            checked={item.checked}
            defaultChecked={item.defaultChecked}
            closeOnSelect={item.closeOnSelect}
          >
            {item.label}
          </MenuCheckboxItem>
        )
      case "radio-group":
        return (
          <MenuRadioGroup
            key={item.name}
            name={item.name}
            value={item.value}
            defaultValue={item.defaultValue}
          >
            {item.label && <MenuGroupLabel>{item.label}</MenuGroupLabel>}
            {item.items.map((radio) => (
              <MenuRadioItem
                key={radio.value}
                value={radio.value}
                disabled={radio.disabled}
              >
                {radio.label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        )
      case "submenu":
        return (
          <MenuSub key={`submenu-${index}`}>
            <MenuSubTrigger disabled={item.disabled}>
              {item.label}
            </MenuSubTrigger>
            <MenuSubContent>
              <MenuItems items={item.items} />
            </MenuSubContent>
          </MenuSub>
        )
    }
  })
}

export { createMenuController } from "@ui-sdk/core/menu"
export type {
  MenuApi,
  MenuArrowState,
  MenuCheckboxItemProps,
  MenuCheckboxItemState,
  MenuActionDetails,
  MenuCheckedChangeDetails,
  MenuCheckedChangeReason,
  MenuContentState,
  MenuContextTriggerProps,
  MenuContextTriggerState,
  MenuController,
  MenuData,
  MenuDataItem,
  MenuDismissReason,
  MenuItemIndicatorProps,
  MenuItemIndicatorState,
  MenuItemProps,
  MenuItemState,
  MenuOpenChangeReason,
  MenuOpenOptions,
  MenuOptions,
  MenuPayloadChangeReason,
  MenuPrimitive,
  MenuRadioGroupProps,
  MenuRadioGroupState,
  MenuRadioItemProps,
  MenuRadioItemState,
  MenuSubTriggerProps,
  MenuTriggerProps,
  MenuTriggerState,
  MenuValueChangeDetails,
  MenuValueChangeReason,
} from "@ui-sdk/core/menu"

export {
  Menu,
  MenuArrow,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIndicator,
  MenuItems,
  type MenuProps,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  type MenuSubProps,
  MenuSubTrigger,
  MenuTrigger,
}
