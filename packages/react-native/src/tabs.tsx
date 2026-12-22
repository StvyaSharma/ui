import {
  tabs,
  type TabsTabIconProps,
  type TabsTabIconState,
} from "@ui-sdk/core/tabs"
import { tabsItemIcons } from "@ui-sdk/core/renderer"
import * as React from "react"
import {
  createParts,
  useHandle,
  usePart,
  type PartProps,
} from "./use-primitive"

const parts = createParts(tabs, {
  root: "view",
  list: "view",
  tab: "button",
  panel: "view",
})

/**
 * Layered sections of content, one shown at a time.
 * `T` is inferred from `value`, `defaultValue` or `onValueChange`.
 * @experimental
 */
const Tabs = parts.Root

/**
 * The row of tabs, a tablist with one tab stop and arrow keys between its tabs.
 * @experimental
 */
const TabsList = parts.List

/**
 * A tab. Selecting it shows the panel with the same `value`.
 * @experimental
 */
const TabsTab = parts.Tab

/**
 * An icon inside a tab. A tab with only an icon needs an `aria-label`. Screen readers skip it, and
 * `mirror` flips it in right-to-left text.
 * @experimental
 */
function TabsTabIcon({
  mirror,
  ...rest
}: PartProps<"view", TabsTabIconState> & TabsTabIconProps) {
  const owner = useHandle(tabs)
  owner.instance.use(tabsItemIcons)
  const id = React.useId()
  return usePart(owner, "tab-icon", { id, mirror }, rest, "view")
}

/**
 * The content of the tab with the same `value`, shown while that tab is selected.
 * @experimental
 */
const TabsPanel = parts.Panel

export { createTabsController } from "@ui-sdk/core/tabs"
export type {
  TabsApi,
  TabsChangeOptions,
  TabsController,
  TabsDirection,
  TabsListState,
  TabsOptions,
  TabsOrientation,
  TabsPanelProps,
  TabsPanelState,
  TabsPrimitive,
  TabsState,
  TabsTabIconProps,
  TabsTabIconState,
  TabsTabProps,
  TabsTabState,
  TabsValueChangeReason,
} from "@ui-sdk/core/tabs"

export { Tabs, TabsList, TabsPanel, TabsTab, TabsTabIcon }
