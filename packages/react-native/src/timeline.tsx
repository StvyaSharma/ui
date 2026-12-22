import {
  timeline,
  type TimelineDescriptionState,
  type TimelineItemProps,
  type TimelineItemState,
  type TimelineOptions,
  type TimelineState,
  type TimelineTimeState,
  type TimelineTitleState,
} from "@ui-sdk/core/timeline"
import type * as React from "react"
import { useFlag, useListed } from "./popup"
import {
  createParts,
  useAround,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(timeline, {
  item: "view",
  marker: "view",
  connector: "view",
})

/**
 * The props of `Timeline`.
 * @experimental
 */
type TimelineProps = Omit<TimelineOptions, "loop"> &
  PartProps<"view", TimelineState>

/**
 * A list of dated events, like an activity feed or an order's history.
 * @experimental
 */
function Timeline({
  orientation,
  feed,
  busy,
  controller,
  debug,
  ...props
}: TimelineProps) {
  const handle = usePrimitive(timeline, {
    orientation,
    feed,
    busy,
    controller,
    debug,
  })
  useFlag(handle, "bound")
  return usePart(handle, "root", {}, props)
}

/**
 * One event. A screen reader reads its parts one by one, so links and buttons inside stay reachable.
 * @experimental
 */
const TimelineItem = parts.Item as React.FC<
  TimelineItemProps & PartProps<"view", TimelineItemState>
>

/**
 * The dot or icon that marks its event on the line. Hidden from screen readers.
 * @experimental
 */
const TimelineMarker = parts.Marker

/**
 * The line between its event's marker and the next one. Hidden from screen readers.
 * @experimental
 */
const TimelineConnector = parts.Connector

function useText(
  slot: "time" | "title" | "description",
  props: PartProps<"text", TimelineTitleState>
) {
  const handle = useHandle(timeline)
  const { value, status } = (useAround(timeline, "item") ??
    {}) as TimelineItemProps
  useListed(handle, `${slot}s`, value as string)
  return usePart(handle, slot, { value, status }, props, "text")
}

/**
 * When its event happened.
 * @experimental
 */
function TimelineTime(props: PartProps<"text", TimelineTimeState>) {
  return useText("time", props)
}

/**
 * What happened. It names its event.
 * @experimental
 */
function TimelineTitle(props: PartProps<"text", TimelineTitleState>) {
  return useText("title", props)
}

/**
 * More about its event.
 * @experimental
 */
function TimelineDescription(
  props: PartProps<"text", TimelineDescriptionState>
) {
  return useText("description", props)
}

export { createTimelineController } from "@ui-sdk/core/timeline"
export type {
  TimelineApi,
  TimelineConnectorState,
  TimelineController,
  TimelineDescriptionState,
  TimelineItemProps,
  TimelineItemState,
  TimelineMarkerState,
  TimelineOptions,
  TimelineOrientation,
  TimelinePrimitive,
  TimelineState,
  TimelineStatus,
  TimelineTimeState,
  TimelineTitleState,
} from "@ui-sdk/core/timeline"

export {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  type TimelineProps,
  TimelineTime,
  TimelineTitle,
}
