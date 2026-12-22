import { collapsible } from "@ui-sdk/core/collapsible"
import { createParts } from "./use-primitive"

const parts = createParts(collapsible, {
  root: "view",
  trigger: "button",
  panel: "view",
})

/**
 * A panel of content that a button shows and hides. Put its trigger and panel inside.
 * @experimental
 */
const Collapsible = parts.Root

/**
 * The button that opens and closes the panel. It says whether the panel is open with `aria-expanded`.
 * @experimental
 */
const CollapsibleTrigger = parts.Trigger

/**
 * The content the trigger shows and hides. Closed, it leaves the page unless `keepMounted` or
 * `hiddenUntilFound` keeps it.
 * @experimental
 */
const CollapsiblePanel = parts.Panel

export { createCollapsibleController } from "@ui-sdk/core/collapsible"
export type {
  CollapsibleApi,
  CollapsibleChangeOptions,
  CollapsibleController,
  CollapsibleOpenChangeReason,
  CollapsibleOptions,
  CollapsiblePanelProps,
  CollapsiblePanelState,
  CollapsiblePrimitive,
  CollapsibleState,
  CollapsibleTriggerProps,
  CollapsibleTriggerState,
} from "@ui-sdk/core/collapsible"

export { Collapsible, CollapsiblePanel, CollapsibleTrigger }
