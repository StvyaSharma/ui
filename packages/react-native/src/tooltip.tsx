import { tooltipArrow } from "@ui-sdk/core/renderer"
import {
  tooltip,
  type TooltipArrowState,
  type TooltipContentState,
  type TooltipOptions,
  type TooltipTriggerProps,
  type TooltipTriggerState,
} from "@ui-sdk/core/tooltip"
import * as React from "react"
import { useTextFor } from "./names"
import {
  Connected,
  Popup,
  useControllerEntry,
  useTrigger,
  type PlacementProps,
} from "./popup"
import { popupContent, useArrowProps } from "./popup-parts"
import { pressEvent } from "./press-event"
import { mergeRefs } from "./render-element"
import {
  HandleScope,
  renderElement,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

/**
 * The props of `Tooltip`.
 * @experimental
 */
type TooltipProps = Pick<
  TooltipOptions,
  | "controller"
  | "debug"
  | "defaultOpen"
  | "disabled"
  | "onOpenChange"
  | "onOpenChangeComplete"
  | "onPayloadChange"
  | "open"
  | "toggleable"
  | "type"
> & { children?: React.ReactNode }

/**
 * A short label or hint that a long press on its trigger shows. Screen readers read it with the trigger, so
 * nobody has to find it to hear it.
 * @experimental
 */
function Tooltip({ children, ...options }: TooltipProps) {
  const handle = usePrimitive(tooltip, options)
  useControllerEntry(options.controller, handle)
  return <HandleScope handle={handle}>{children}</HandleScope>
}

/**
 * The element the tooltip names or describes, usually a button. With `toggleable`, a press shows the tooltip.
 * @experimental
 */
function TooltipTrigger({
  controller,
  ...props
}: PartProps<"button", TooltipTriggerState> & TooltipTriggerProps) {
  const { payload: _, render, ...rest } = props
  const unconnected = () =>
    renderElement("button", rest, render, { open: false })
  return (
    <Connected
      primitive={tooltip}
      controller={controller}
      fallback={unconnected}
    >
      <TriggerPart {...props} />
    </Connected>
  )
}

function TriggerPart({
  payload,
  onPress,
  onLongPress,
  ref,
  ...props
}: PartProps<"button", TooltipTriggerState> & TooltipTriggerProps) {
  const handle = useHandle(tooltip)
  const trigger = useTrigger(handle, onPress)
  const id = React.useId()
  return usePart(
    handle,
    "trigger",
    { id, payload },
    {
      ...props,
      ref: ref ? mergeRefs(ref, trigger.ref) : trigger.ref,
      onPress: trigger.onPress,
      onLongPress(event) {
        onLongPress?.(event)
        trigger.anchor()
        handle.api.internal.control.show({
          reason: "trigger-press",
          event: pressEvent(event),
          trigger: id,
          payload,
        })
      },
    },
    "button"
  )
}

/**
 * The tooltip itself, positioned against its trigger. The next touch closes it, and in an `OverlayRoot` still
 * lands on what it touches.
 * @experimental
 */
function TooltipContent<Payload = unknown>({
  side = "top",
  align = "center",
  sideOffset,
  alignOffset,
  collisionPadding,
  arrowPadding,
  anchor,
  ...props
}: PartProps<"view", TooltipContentState<Payload>> & PlacementProps) {
  const handle = useHandle(tooltip)
  const content = React.useRef(null)
  const { instance } = handle
  const element = usePart(
    handle,
    "content",
    {},
    popupContent(props, content) as PartProps<"view", TooltipContentState>
  )
  // The trigger is named or described by it while it's closed too.
  useTextFor(
    `${instance.id}-content`,
    typeof props.children === "function" ? null : props.children
  )
  return (
    <Popup
      focuses={false}
      handle={handle}
      element={element}
      content={content}
      onDismiss={(reason, event) =>
        handle.api.internal.control.hide({ reason, event })
      }
      animation="fade"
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
 * An arrow on the tooltip's edge that points at its trigger. Draw it pointing up: it turns with the side.
 * @experimental
 */
function TooltipArrow(props: PartProps<"view", TooltipArrowState>) {
  const handle = useHandle(tooltip)
  handle.instance.use(tooltipArrow)
  return usePart(handle, "arrow", {}, useArrowProps(props))
}

export { createTooltipController } from "@ui-sdk/core/tooltip"
export type {
  TooltipApi,
  TooltipArrowState,
  TooltipContentState,
  TooltipController,
  TooltipOpenChangeReason,
  TooltipOptions,
  TooltipPayloadChangeReason,
  TooltipPrimitive,
  TooltipTriggerProps,
  TooltipTriggerState,
} from "@ui-sdk/core/tooltip"

export {
  Tooltip,
  TooltipArrow,
  TooltipContent,
  type TooltipProps,
  TooltipTrigger,
}
