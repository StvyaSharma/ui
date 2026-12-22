import {
  waterfall as waterfallPrimitive,
  type WaterfallAxisProps,
  type WaterfallAxisState,
  type WaterfallOptions,
  type WaterfallRowProps,
  type WaterfallRowState,
  type WaterfallState,
  type WaterfallTimeProps,
  type WaterfallTimeState,
} from "@ui-sdk/core/waterfall"
import * as React from "react"
import { StyleSheet, Text, View, type ViewStyle } from "react-native"
import { createContext } from "./contexts"
import { pressEvent } from "./press-event"
import { under, withAfter } from "./track"
import {
  createParts,
  useHandle,
  readIn,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

// The span the parts in a row show.
const RowContext = createContext("")

const parts = createParts(waterfallPrimitive, {
  "header-row": "view",
  "column-header": "view",
  axis: "view",
  "row-header": "view",
  indicator: "button",
  cell: "view",
})

/**
 * The props of `Waterfall`.
 * @experimental
 */
type WaterfallProps = Omit<
  PartProps<"view", WaterfallState>,
  keyof WaterfallOptions
> &
  Omit<WaterfallOptions, "onHighlight">

/**
 * A trace's spans on a shared time axis, as a tree of rows you expand and
 * collapse. Without children, it renders a row for every span.
 * @experimental
 */
function Waterfall({
  items,
  range,
  value,
  defaultValue,
  onValueChange,
  expanded,
  defaultExpanded,
  onExpandedChange,
  format,
  locale,
  getBarLabel,
  controller,
  debug,
  children,
  ...props
}: WaterfallProps) {
  const waterfall = usePrimitive(waterfallPrimitive, {
    items,
    range,
    value,
    defaultValue,
    onValueChange,
    expanded,
    defaultExpanded,
    onExpandedChange,
    format,
    locale,
    getBarLabel,
    controller,
    debug,
  })
  const content =
    children ??
    readIn(waterfall, () => waterfall.api.internal.all()).map((item) => (
      <WaterfallRow key={item.value} value={item.value}>
        <WaterfallRowHeader
          style={({ level }) => [
            styles.header,
            { paddingStart: (level - 1) * 16 },
          ]}
        >
          {item.children && (
            <WaterfallIndicator>
              {({ expanded: isOpen }) => <Text>{isOpen ? "▾" : "▸"}</Text>}
            </WaterfallIndicator>
          )}
          <Text>{item.label}</Text>
        </WaterfallRowHeader>
        <WaterfallBar />
      </WaterfallRow>
    ))
  return usePart(waterfall, "root", {}, { ...props, children: content })
}

/**
 * The row of column headers, above the rows.
 * @experimental
 */
const WaterfallHeaderRow = parts.HeaderRow

/**
 * A column's header, like "Name" or "Timeline".
 * @experimental
 */
const WaterfallColumnHeader = parts.ColumnHeader

/**
 * The ruler of round times above the bars, hidden from screen readers. Without children, it renders its ticks.
 * @experimental
 */
function WaterfallAxis({
  children = ticks,
  ...props
}: PartProps<"view", WaterfallAxisState> & WaterfallAxisProps) {
  return <parts.Axis {...props}>{children}</parts.Axis>
}

const ticks = (state: WaterfallAxisState) =>
  state.ticks.map((tick) => <WaterfallTick key={tick.time} time={tick.time} />)

/**
 * One time on the axis, at its place along it. Without children, it shows the time.
 * @experimental
 */
function WaterfallTick({
  children = label,
  style,
  ...props
}: PartProps<"text", WaterfallTimeState> & WaterfallTimeProps) {
  const { time } = props
  return usePart(
    waterfallPrimitive,
    "tick",
    { time, id: String(time) } as WaterfallTimeProps,
    { numberOfLines: 1, ...props, children, style: under(placeOf, style) },
    "text"
  )
}

const label = (state: WaterfallTimeState) => state.label
const placeOf = ({ position }: { position: number }) =>
  ({ position: "absolute", start: `${position}%` }) as ViewStyle

/**
 * A moment across every row, like when a page loaded. Put it over the bars, in a view as wide as they are.
 * @experimental
 */
function WaterfallMark({
  time,
  style,
  ...props
}: PartProps<"view", WaterfallTimeState> & WaterfallTimeProps) {
  return usePart(
    waterfallPrimitive,
    "mark",
    { time, id: String(time) } as WaterfallTimeProps,
    {
      pointerEvents: "none",
      ...props,
      style: under(
        (state) => ({
          ...placeOf(state),
          ...styles.mark,
          display: state.outside ? "none" : "flex",
        }),
        style
      ),
    }
  )
}

/**
 * One span's row, a button that selects it. Screen readers hear its header and its bar's times together, and
 * expand it with its action.
 * @experimental
 */
function WaterfallRow({
  value,
  style,
  onAccessibilityAction,
  ...props
}: PartProps<"button", WaterfallRowState> & WaterfallRowProps) {
  const { api, instance } = useHandle(waterfallPrimitive)
  const isOpen = React.useSyncExternalStore(instance.subscribe, () =>
    api.isExpanded(value)
  )
  const action = isOpen ? "collapse" : "expand"
  const row = usePart(
    waterfallPrimitive,
    "row",
    { value },
    {
      accessibilityActions: api.internal.isBranch(value)
        ? [{ name: action }]
        : undefined,
      ...props,
      style: under(styles.row, style),
      onAccessibilityAction(event) {
        onAccessibilityAction?.(event)
        if (event.nativeEvent.actionName === action) {
          api.toggle(value, { reason: "trigger-press", event: pressEvent() })
        }
      },
    },
    "button"
  )
  return <RowContext.Provider value={value}>{row}</RowContext.Provider>
}

/**
 * The cell that names the span. Put the indicator and the span's label in it.
 * @experimental
 */
const WaterfallRowHeader = parts.RowHeader

/**
 * The arrow that expands and collapses a span with children.
 * @experimental
 */
const WaterfallIndicator = parts.Indicator

/**
 * A cell of your own, like a status or a size.
 * @experimental
 */
const WaterfallCell = parts.Cell

/**
 * The cell on the time axis, which screen readers hear as the span's start and duration. It draws the span's
 * bar, which `barStyle` styles.
 * @experimental
 */
function WaterfallBar({
  barStyle,
  children,
  style,
  ...props
}: PartProps<"view", WaterfallRowState> & {
  /** Styles the bar in the cell, or a function of the row's state that returns them. */
  barStyle?: ViewStyle | ((state: WaterfallRowState) => ViewStyle)
}) {
  const { api, instance } = useHandle(waterfallPrimitive)
  const value = React.useContext(RowContext)
  const start = React.useSyncExternalStore(
    instance.subscribe,
    () => api.internal.placement(instance.get(), value).start
  )
  const size = React.useSyncExternalStore(
    instance.subscribe,
    () => api.internal.placement(instance.get(), value).size
  )
  return usePart(
    waterfallPrimitive,
    "bar",
    { value },
    {
      ...props,
      style: under(styles.track, style),
      children: withAfter(children, (state: WaterfallRowState) => (
        <View
          style={[
            styles.bar,
            { start: `${start}%`, width: `${size}%` },
            typeof barStyle === "function" ? barStyle(state) : barStyle,
          ]}
        />
      )),
    }
  )
}

const styles = StyleSheet.create({
  header: { flex: 1, flexDirection: "row" },
  bar: { position: "absolute", top: 0, bottom: 0, minWidth: 2 },
  mark: { top: 0, bottom: 0 },
  row: { flexDirection: "row" },
  track: { flex: 2 },
})

export {
  createWaterfallController,
  visibleWaterfallRows,
} from "@ui-sdk/core/waterfall"
export type {
  ListHighlightDetails,
  NumberFormat,
  WaterfallApi,
  WaterfallAxisProps,
  WaterfallAxisState,
  WaterfallBarLabelDetails,
  WaterfallChangeOptions,
  WaterfallController,
  WaterfallData,
  WaterfallDataItem,
  WaterfallDataRow,
  WaterfallExpandedChangeReason,
  WaterfallOptions,
  WaterfallPrimitive,
  WaterfallRowPartProps,
  WaterfallRowProps,
  WaterfallRowState,
  WaterfallState,
  WaterfallTickData,
  WaterfallTimeProps,
  WaterfallTimeState,
  WaterfallValueChangeReason,
} from "@ui-sdk/core/waterfall"

export {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallMark,
  WaterfallRow,
  WaterfallRowHeader,
  WaterfallTick,
  type WaterfallProps,
}
