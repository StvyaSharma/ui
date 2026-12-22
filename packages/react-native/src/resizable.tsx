import {
  resizable,
  type ResizableHandleProps,
  type ResizableHandleState,
  type ResizableOptions,
  type ResizablePanelProps,
  type ResizablePanelState,
  type ResizableState,
} from "@ui-sdk/core/resizable"
import * as React from "react"
import { I18nManager, type HostInstance, type ViewStyle } from "react-native"
import { createContext } from "./contexts"
import { useDrag } from "./drag"
import { useGestures, type Live } from "./gestures-context"
import { keyEvent } from "./press-event"
import { mergeRefs } from "./render-element"
import { stepActions, stepWith, under } from "./track"
import {
  extendHandle,
  usePart,
  usePrimitive,
  type PartProps,
  type PrimitiveHandle,
} from "./use-primitive"

type Panel = {
  el: HostInstance | null
  props: ResizablePanelProps
  length: number
}

// What the web reads from the page: the group's panels and handles, and the space panels share.
type Group = {
  panels: Map<string, Panel>
  handles: Map<string, HostInstance | null>
  schedule: () => void
}

type ResizableContextValue = PrimitiveHandle<typeof resizable> &
  Group & { live: Live | null }

const ResizableContext = createContext<ResizableContextValue | null>(null)

function useGroup(part: string) {
  const context = React.useContext(ResizableContext)
  if (!context) {
    throw new Error(`${part} must be used inside <Resizable>.`)
  }
  return context
}

// Where `b` comes from `a`: 1 after it, -1 before. A test renderer can't say, and keeps the order they mounted in.
function orderOf(a: HostInstance | null, b: HostInstance | null) {
  if (!a || !b || a === b || !a.compareDocumentPosition) {
    return 0
  }
  return a.compareDocumentPosition(b) & 4 ? 1 : -1
}

function connect(handle: PrimitiveHandle<typeof resizable>) {
  const { setHandles, setPanels } = handle.api.internal
  let queued = false
  const group: Group = {
    panels: new Map(),
    handles: new Map(),
    schedule() {
      if (queued) {
        return
      }
      queued = true
      queueMicrotask(() => {
        queued = false
        const panels = [...group.panels].sort(([, a], [, b]) =>
          orderOf(b.el, a.el)
        )
        const lengths = panels.map(([, panel]) => panel.length)
        setPanels(
          panels.map(([key]) => key),
          panels.map(([, panel]) => panel.props),
          // Unknown until every panel has laid out.
          lengths.every((length) => length > 0)
            ? lengths.reduce((sum, length) => sum + length, 0)
            : 0
        )
        const handles: Record<string, number> = {}
        ;[...group.handles.entries()].forEach(([key, el], mounted) => {
          const orders = panels.map(([, panel]) => orderOf(panel.el, el))
          handles[key] = orders.includes(0) ? mounted : orders.lastIndexOf(1)
        })
        setHandles(handles)
      })
    },
  }
  return group
}

/**
 * The props of `Resizable`.
 * @experimental
 */
type ResizableProps = ResizableOptions & PartProps<"view", ResizableState>

/**
 * The group: lays its panels out along its orientation. Give it a size. `autoSaveId` needs a `storage`, like
 * one over MMKV, since React Native has no `localStorage`.
 * @experimental
 */
function Resizable({
  layout,
  defaultLayout,
  onLayoutChange,
  onLayoutCommit,
  orientation,
  disabled,
  step,
  largeStep,
  autoSaveId,
  storage,
  controller,
  debug,
  style,
  ...props
}: ResizableProps) {
  const handle = usePrimitive(resizable, {
    layout,
    defaultLayout,
    onLayoutChange,
    onLayoutCommit,
    orientation,
    disabled,
    step,
    largeStep,
    autoSaveId,
    storage,
    controller,
    debug,
  })
  const [group] = React.useState(() => connect(handle))
  const { instance } = handle
  const live = useGestures().useLive(
    instance.subscribe,
    () => instance.get().layout
  )
  const context = React.useMemo(
    () => extendHandle(handle, { ...group, live }),
    [handle, group, live]
  )
  return (
    <ResizableContext.Provider value={context}>
      {usePart(
        handle,
        "root",
        {},
        {
          ...props,
          style: under(
            (state) => ({
              flexDirection:
                state.orientation === "vertical" ? "column" : "row",
            }),
            style
          ),
        }
      )}
    </ResizableContext.Provider>
  )
}

/**
 * A panel. Its size is its share of the group, which it takes with `flexGrow`. Give it an `id` to name it in a saved
 * layout or a controller's `collapse`.
 * @experimental
 */
function ResizablePanel({
  id: ownId,
  defaultSize,
  minSize,
  maxSize,
  collapsible,
  collapsedSize,
  ref,
  style,
  onLayout,
  ...props
}: PartProps<"view", ResizablePanelState> & ResizablePanelProps) {
  const context = useGroup("ResizablePanel")
  const { instance, live, panels, schedule } = context
  const madeId = React.useId()
  const id = ownId ?? madeId
  const own = {
    id,
    defaultSize,
    minSize,
    maxSize,
    collapsible,
    collapsedSize,
  } as ResizablePanelProps
  const el = React.useRef<HostInstance>(null)
  React.useLayoutEffect(() => {
    panels.set(id, { el: el.current, props: own, length: 0 })
    return () => {
      panels.delete(id)
      schedule()
    }
  }, [id, panels, schedule])
  React.useLayoutEffect(() => {
    panels.get(id)!.props = own
    schedule()
  }, [
    id,
    panels,
    schedule,
    defaultSize,
    minSize,
    maxSize,
    collapsible,
    collapsedSize,
  ])
  const size = React.useSyncExternalStore(
    instance.subscribe,
    () => instance.get().sizes[id]
  )
  const index = React.useSyncExternalStore(instance.subscribe, () =>
    instance.get().ids.indexOf(id)
  )
  const place = useGestures().useLivePart(live, { kind: "panel", index })
  return usePart(context, "panel", own, {
    ...props,
    ...(place && { live: place }),
    "aria-hidden": size === 0 || undefined,
    ref: ref ? mergeRefs(ref, el) : el,
    style: under(
      panelStyle(size ?? defaultSize, context.state.orientation === "vertical"),
      style
    ),
    onLayout(event) {
      onLayout?.(event)
      const { width, height } = event.nativeEvent.layout
      const isVertical = instance.get().orientation === "vertical"
      const length = isVertical ? height : width
      const panel = panels.get(id)
      // A collapsed panel takes none of the space, which still counts as laid out.
      if (panel) {
        panel.length = length || Number.MIN_VALUE
        schedule()
      }
    },
  })
}

// Its share is what it grows to. React Native keeps an old `flexBasis` when a new one replaces it, so that stays 0.
function panelStyle(
  size: ResizablePanelProps["defaultSize"],
  isVertical: boolean
) {
  const share = parseFloat(String(size ?? 1))
  const isLength = typeof size === "string" && !size.endsWith("%")
  return {
    flexGrow: isLength ? 0 : share,
    flexShrink: 1,
    flexBasis: 0,
    [isVertical ? "minHeight" : "minWidth"]: isLength ? share : undefined,
    overflow: "hidden",
  } as ViewStyle
}

/**
 * The handle between two panels, to drag. Screen readers move it by swiping up and down, and its `toggle`
 * action collapses or expands the panel beside it.
 * @experimental
 */
function ResizableHandle({
  id: ownId,
  disabled,
  ref,
  onAccessibilityAction,
  ...props
}: PartProps<"view", ResizableHandleState> & ResizableHandleProps) {
  const context = useGroup("ResizableHandle")
  const { api, instance, handles, live, panels, schedule } = context
  const {
    commitKeys,
    dragBy,
    endDrag,
    handleIndex,
    handleValue,
    keydown,
    startDrag,
    toggle,
  } = api.internal
  const madeId = React.useId()
  const id = ownId ?? madeId
  // Where the drag started, and the pixels panels share, negative where they start on the right.
  const path = React.useRef({ from: 0, space: 1, vertical: false })
  const drag = useDrag(
    (event) => {
      const index = handleIndex(id)
      const space = [...panels.values()].reduce(
        (sum, { length }) => sum + length,
        0
      )
      if (disabled || index === null || space < 1 || !startDrag(index, id)) {
        return
      }
      const vertical = instance.get().orientation === "vertical"
      const along = ({ x, y }: { x: number; y: number }) => (vertical ? y : x)
      const from = along({ x: event.clientX, y: event.clientY })
      const signed = !vertical && I18nManager.isRTL ? -space : space
      path.current = { from, space: signed, vertical }
      event.follow?.({
        onMove: (sample) =>
          dragBy(((along(sample) - from) / signed) * 100, sample.event),
        onEnd: (end) => endDrag(end),
      })
    },
    {
      disabled: disabled || context.state.disabled,
      hitSlop: 12,
      live,
      motion() {
        const now = api.internal.dragging()
        return now ? { kind: "panels", ...now, ...path.current } : null
      },
    }
  )
  React.useLayoutEffect(() => {
    handles.set(id, drag.ref.current)
    schedule()
    return () => {
      handles.delete(id)
      schedule()
    }
  }, [id, handles, schedule, drag.ref])
  const value = React.useSyncExternalStore(instance.subscribe, () =>
    handleValue(id)
  )
  const { orientation } = context.state
  const [more, less] =
    orientation === "vertical"
      ? ["ArrowDown", "ArrowUp"]
      : I18nManager.isRTL
        ? ["ArrowLeft", "ArrowRight"]
        : ["ArrowRight", "ArrowLeft"]
  const element = usePart(
    context,
    "handle",
    { id, disabled } as ResizableHandleProps,
    {
      accessible: true,
      accessibilityRole: "adjustable",
      accessibilityActions: [...stepActions, { name: "toggle" }],
      hitSlop: 12,
      ...drag.on(props),
      role: undefined,
      "aria-valuemin": value ? Math.round(value.min) : undefined,
      "aria-valuemax": value ? Math.round(value.max) : undefined,
      "aria-valuenow": value ? Math.round(value.now) : undefined,
      // iOS reads a percentage of its own from a range that starts above 0.
      "aria-valuetext": value ? `${Math.round(value.now)}%` : undefined,
      ref: ref ? mergeRefs(ref, drag.ref) : drag.ref,
      onAccessibilityAction(event) {
        const el = undefined as unknown as HTMLElement
        stepWith((direction) => {
          if (!disabled) {
            keydown(keyEvent(direction > 0 ? more : less), id, el)
            commitKeys()
          }
        }, onAccessibilityAction)(event)
        if (event.nativeEvent.actionName === "toggle" && !disabled) {
          toggle(id, keyEvent("Enter"))
        }
      },
    }
  )
  return drag.wrap(element)
}

export {
  createResizableController,
  resizableStorageKey,
} from "@ui-sdk/core/resizable"
export type {
  ResizableApi,
  ResizableChangeOptions,
  ResizableController,
  ResizableHandleProps,
  ResizableHandleState,
  ResizableLayoutChangeDetails,
  ResizableLayoutChangeReason,
  ResizableLayoutCommitDetails,
  ResizableOptions,
  ResizablePanelProps,
  ResizablePanelState,
  ResizablePrimitive,
  ResizableSize,
  ResizableState,
  ResizableStorage,
} from "@ui-sdk/core/resizable"

export { Resizable, ResizableHandle, ResizablePanel, type ResizableProps }
