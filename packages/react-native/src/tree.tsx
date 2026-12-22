import {
  tree as treePrimitive,
  type TreeGroupState,
  type TreeItemData,
  type TreeItemProps,
  type TreeItemState,
  type TreeMode,
  type TreeOptions,
  type TreeState,
} from "@ui-sdk/core/tree"
import * as React from "react"
import { View } from "react-native"
import { createContext } from "./contexts"
import { pressEvent } from "./press-event"
import {
  createParts,
  readIn,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(treePrimitive, {
  label: "text",
  indicator: "button",
  checkbox: "button",
  group: "view",
})

// The item the items in a group belong to.
const ItemContext = createContext<string | null>(null)

type WebOnly = "focusableWhenDisabled" | "hiddenUntilFound" | "keepMounted"

/**
 * The props of `Tree`.
 * @experimental
 */
type TreeProps<Mode extends TreeMode = "single"> = Omit<
  PartProps<"view", TreeState>,
  keyof TreeOptions
> &
  Omit<TreeOptions<Mode>, WebOnly>

/**
 * A tree of items that expand and collapse. Pass `items`, or write them as parts.
 * @experimental
 */
function Tree<Mode extends TreeMode = "single">({
  items,
  paths,
  mode,
  value,
  defaultValue,
  onValueChange,
  activation,
  expanded,
  defaultExpanded,
  onExpandedChange,
  expandOnPress,
  checkable,
  checked,
  defaultChecked,
  onCheckedChange,
  checkStrategy,
  onAction,
  pendingAnnouncement,
  loadChildren,
  current,
  onHighlight,
  disabled,
  announcement,
  controller,
  debug,
  children,
  ...props
}: TreeProps<Mode>) {
  const tree = usePrimitive(treePrimitive, {
    items,
    paths,
    mode,
    value,
    defaultValue,
    onValueChange,
    activation,
    expanded,
    defaultExpanded,
    onExpandedChange,
    expandOnPress,
    checkable,
    checked,
    defaultChecked,
    onCheckedChange,
    checkStrategy,
    onAction,
    pendingAnnouncement,
    loadChildren,
    current,
    onHighlight,
    disabled,
    announcement,
    controller,
    debug,
  } as TreeOptions)
  // Without children, a data tree renders its items.
  const data = readIn(tree, () => tree.api.internal.items())
  const content = children ?? (data && <TreeItems items={data} />)
  return (
    <ItemContext.Provider value={null}>
      {usePart(tree, "root", {}, { ...props, children: content })}
    </ItemContext.Provider>
  )
}

/**
 * The props of `TreeItem`.
 * @experimental
 */
type TreeItemElementProps = Omit<
  PartProps<"button", TreeItemState>,
  "children" | keyof TreeItemProps
> &
  Omit<TreeItemProps, "parent"> & { children?: React.ReactNode }

/**
 * An item: a button with a `TreeItemLabel`, and below it the item's children, in a `TreeGroup` right inside
 * the item, which makes it a branch. Its props go to the button. Set `branch` for one whose children load later.
 * @experimental
 */
function TreeItem({ children, ...props }: TreeItemElementProps) {
  const parent = React.useContext(ItemContext)
  const groups: React.ReactNode[] = []
  const row: React.ReactNode[] = []
  for (const child of React.Children.toArray(children)) {
    const isGroup = React.isValidElement(child) && child.type === TreeGroup
    ;(isGroup ? groups : row).push(child)
  }
  return (
    <ItemContext.Provider value={props.value}>
      <View>
        <TreeRow
          {...props}
          parent={parent}
          branch={props.branch ?? (groups.length > 0 || undefined)}
        >
          {row}
        </TreeRow>
        {groups}
      </View>
    </ItemContext.Provider>
  )
}

function TreeRow({
  value,
  parent,
  branch,
  disabled,
  label,
  accessibilityActions = [],
  onAccessibilityAction,
  ...props
}: TreeItemElementProps & { parent: string | null }) {
  const { api, state } = useHandle(treePrimitive)
  const { pressIndicator, pressCheckbox } = api.internal
  const actions: { name: string }[] = []
  if (branch && !state.expandOnPress) {
    actions.push({
      name: state.expanded.includes(value) ? "collapse" : "expand",
    })
  }
  if (state.checkable) {
    actions.push({ name: "toggle" })
  }
  return usePart(
    treePrimitive,
    "item",
    { value, parent, branch, disabled, label },
    {
      ...props,
      accessibilityActions: [...actions, ...accessibilityActions],
      onAccessibilityAction(event) {
        onAccessibilityAction?.(event)
        const { actionName } = event.nativeEvent
        if (actionName === "toggle") {
          pressCheckbox(value, pressEvent())
        } else if (actionName === "expand" || actionName === "collapse") {
          pressIndicator(value, pressEvent())
        }
      },
    },
    "button"
  )
}

/**
 * The item's text, which names it.
 * @experimental
 */
const TreeItemLabel = parts.Label

/**
 * The arrow that expands and collapses a branch. Screen readers expand it by pressing the item, or with the
 * item's action when `expandOnPress` is off.
 * @experimental
 */
const TreeItemIndicator = parts.Indicator

/**
 * The item's checkbox, with `checkable`. Screen readers hear the item's checked state, and set it with the
 * item's `toggle` action.
 * @experimental
 */
const TreeItemCheckbox = parts.Checkbox

/**
 * A branch's children. Rendered while the branch is expanded.
 * @experimental
 */
function TreeGroup(props: PartProps<"view", TreeGroupState>) {
  const value = React.useContext(ItemContext)
  if (value === null) {
    throw new Error("<TreeGroup> must be used right inside <TreeItem>.")
  }
  return usePart(treePrimitive, "group", { value }, props)
}

/**
 * Renders data items. Used by data trees, and available for custom layouts.
 * @experimental
 */
function TreeItems({ items }: { items: TreeItemData[] }) {
  const { checkable } = useHandle(treePrimitive).state
  return items.map((item) => (
    <TreeItem
      key={item.value}
      value={item.value}
      branch={item.children !== undefined}
      disabled={item.disabled}
    >
      {checkable && <TreeItemCheckbox />}
      <TreeItemLabel>{item.label}</TreeItemLabel>
      {item.children && (
        <TreeGroup>
          <TreeItems items={item.children} />
        </TreeGroup>
      )}
    </TreeItem>
  ))
}

export {
  createTreeController,
  toggleTreeChecked,
  treeCheckedStates,
  treeFromPaths,
  visibleTreeRows,
} from "@ui-sdk/core/tree"
export type {
  ListHighlightDetails,
  TreeActionDetails,
  TreeAnnouncement,
  TreeApi,
  TreeChangeOptions,
  TreeCheckStrategy,
  TreeCheckedChangeReason,
  TreeCheckedState,
  TreeCollection,
  TreeCollectionNode,
  TreeController,
  TreeExpandedChangeReason,
  TreeGroupState,
  TreeItemData,
  TreeItemProps,
  TreeItemState,
  TreeOptions,
  TreePrimitive,
  TreeState,
  TreeRow,
  TreeMode,
  TreeValue,
  TreeValueChangeReason,
} from "@ui-sdk/core/tree"

export {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemCheckbox,
  type TreeItemElementProps,
  TreeItemIndicator,
  TreeItemLabel,
  TreeItems,
  type TreeProps,
}
