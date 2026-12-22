import {
  popover,
  type PopoverArrowState,
  type PopoverContentState,
  type PopoverOptions,
  type PopoverTriggerProps,
  type PopoverTriggerState,
} from "@ui-sdk/core/popover"
import type * as React from "react"
import type { PlacementProps, ReaderFocusProps } from "./popup"
import { popupParts, type AnimationProps } from "./popup-parts"
import type { PartProps } from "./use-primitive"

const parts = popupParts(popover, {
  animation: "none",
  placement: { side: "bottom", align: "center" },
  floats: true,
})

/**
 * The props of `Popover`.
 * @experimental
 */
type PopoverProps = Omit<
  PopoverOptions,
  "closeDelay" | "container" | "delay" | "openOnHover" | "presentation"
> & { children?: React.ReactNode }

/**
 * Rich content in a floating panel, opened from a button. Put its trigger and content inside. In an
 * `OverlayRoot` the page stays usable around it, unless it's `modal` or a screen reader runs.
 * @experimental
 */
const Popover = parts.Root as React.FC<PopoverProps>

/**
 * The button that opens the popover. A trigger outside the popover connects through `controller`.
 * @experimental
 */
const PopoverTrigger = parts.Trigger as React.FC<
  PartProps<"button", PopoverTriggerState> &
    Omit<PopoverTriggerProps, "shortcut">
>

/**
 * The panel itself, positioned against its trigger, named by its title and described by its description.
 * @experimental
 */
const PopoverContent = parts.Content as <Payload = unknown>(
  props: PartProps<"view", PopoverContentState<Payload>> &
    PlacementProps &
    ReaderFocusProps &
    AnimationProps
) => React.ReactNode

/**
 * The popover's title, which names it.
 * @experimental
 */
const PopoverTitle = parts.Title

/**
 * Describes the popover while it's rendered.
 * @experimental
 */
const PopoverDescription = parts.Description

/**
 * A button that closes the popover.
 * @experimental
 */
const PopoverClose = parts.Close as React.FC<PartProps<"button">>

/**
 * An arrow on the panel's edge that points at its trigger. Draw it pointing up: it turns with the side.
 * @experimental
 */
const PopoverArrow = parts.Arrow as React.FC<
  PartProps<"view", PopoverArrowState>
>

export { createPopoverController } from "@ui-sdk/core/popover"
export type {
  PopoverApi,
  PopoverArrowState,
  PopoverContentState,
  PopoverController,
  PopoverDismissReason,
  PopoverOpenChangeReason,
  PopoverOptions,
  PopoverPayloadChangeReason,
  PopoverPrimitive,
  PopoverTriggerProps,
  PopoverTriggerState,
} from "@ui-sdk/core/popover"

export {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  type PopoverProps,
  PopoverTitle,
  PopoverTrigger,
}
