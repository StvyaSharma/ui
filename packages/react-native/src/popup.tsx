// Hosts popups in React Native's `Modal`, which holds the screen reader and
// covers everything, or in the overlay, which leaves the page under it usable.
import type { Primitive } from "@ui-sdk/core"
import {
  computePlacement,
  type PositionOptions,
  type Rect,
} from "@ui-sdk/core/renderer/native"
import * as React from "react"
import {
  AccessibilityInfo,
  Animated,
  I18nManager,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type GestureResponderEvent,
  type HostInstance,
  type ModalProps,
  type ViewProps,
  type ViewStyle,
} from "react-native"
import { createContext } from "./contexts"
import { useControllerTarget } from "./controller-target"
import {
  createHost,
  Hosted,
  Portal,
  useLayerHost,
  useOnTop,
  type DismissReason,
  type Layer,
} from "./layers"
import { useGestures } from "./gestures-context"
import { useReducedMotion } from "./motion"
import { pressEvent } from "./press-event"
import { HandleScope, useNearest, type PrimitiveHandle } from "./use-primitive"

type Anchor = { getBoundingClientRect: () => Rect }
type Handle = PrimitiveHandle<Primitive>

/** Where a popup opens, for a part that takes no element of its own to open beside. */
type AnchorRef = React.RefObject<HostInstance | null>

/** How a popup is placed. The same names as on the web, without the ones that need CSS. */
type PlacementProps = Omit<PositionOptions, "arrow"> & {
  /** What the popup opens beside, instead of its trigger. */
  anchor?: AnchorRef
}

/** A placement that puts the popup over its anchor instead of beside it, like a search over its field. */
type Placement = PlacementProps & { covers?: boolean }

/** Where the screen reader goes as a popup opens and closes. */
type ReaderFocusProps = {
  /** What the screen reader reads first, instead of the popup itself. A text field takes the keyboard too. */
  initialFocus?: AnchorRef
  /** What the screen reader returns to on close, instead of the trigger. */
  finalFocus?: AnchorRef
}

const emptyRect = { x: 0, y: 0, width: 0, height: 0 }

// Missing in a test renderer, which lays nothing out.
function rectOf(anchor: Anchor | null | undefined) {
  const rect = anchor?.getBoundingClientRect?.()
  return rect
    ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    : emptyRect
}

type Anchors = {
  all: Set<HostInstance>
  last?: Anchor
  /** The element pressed, when `last` is a point on it. */
  from?: unknown
}
const anchors = new WeakMap<object, Anchors>()

function anchorsOf({ instance }: Handle) {
  let own = anchors.get(instance)
  if (!own) {
    anchors.set(instance, (own = { all: new Set() }))
  }
  return own
}

/** The trigger that opened the popup last, or the first one there is. */
function anchorOf(handle: Handle) {
  const { all, last } = anchorsOf(handle)
  return last ?? all.values().next().value
}

/** Whether a place is on one of the popup's triggers, or what it opened beside. */
function isOnTrigger(handle: Handle, x: number, y: number) {
  const { all, last } = anchorsOf(handle)
  return [...all, last].some((el) => {
    const rect = rectOf(el as Anchor | undefined)
    return (
      rect.width > 0 &&
      x >= rect.x &&
      x <= rect.x + rect.width &&
      y >= rect.y &&
      y <= rect.y + rect.height
    )
  })
}

/** Places the popup at a point of the screen, like where a long press was. */
function anchorAt(handle: Handle, x: number, y: number, from: unknown) {
  const known = anchorsOf(handle)
  known.last = {
    getBoundingClientRect: () => ({ x, y, width: 0, height: 0 }),
  }
  known.from = from
}

/** Where the screen reader goes back to. */
const returnTo = (handle: Handle) => anchorsOf(handle).from ?? anchorOf(handle)

/** A trigger's `ref` and `onPress`, which make it what the popup opens beside and returns to. */
function useTrigger(
  handle: Handle,
  onPress?: ((event: GestureResponderEvent) => void) | null
) {
  const own = React.useRef<HostInstance>(null)
  const ref = React.useCallback(
    (el: HostInstance | null) => {
      if (!el) {
        return
      }
      const known = anchorsOf(handle)
      own.current = el
      known.all.add(el)
      return () => {
        known.all.delete(el)
        if (known.last === el) {
          known.last = undefined
        }
      }
    },
    [handle]
  )
  /** Makes it what the popup opens beside, for one that something else than a press opens. */
  const anchor = () => {
    const known = anchorsOf(handle)
    known.last = own.current ?? undefined
    known.from = undefined
  }
  return {
    ref,
    anchor,
    onPress(event: GestureResponderEvent) {
      anchor()
      onPress?.(event)
    },
  }
}

/** Moves the screen reader to an element. Does nothing while none runs. */
function moveReader(el: unknown) {
  const target = el as HostInstance | null | undefined
  if (target && "setNativeProps" in target) {
    AccessibilityInfo.sendAccessibilityEvent(target, "focus")
  }
}

/** Puts the caret in a text field, or the screen reader on anything else. */
function focusFirst(el: unknown) {
  if (el && "isFocused" in (el as object)) {
    ;(el as { focus: () => void }).focus()
  } else {
    moveReader(el)
  }
}

type Store = { get: () => any; set: (patch: object) => void }

const storeOf = (handle: Handle) =>
  (handle.api as { internal: { store: Store } }).internal.store

/** Sets a flag in core's state while the part shows, which the web learns from the page. */
function useFlag(handle: Handle, name: string) {
  const store = storeOf(handle)
  React.useLayoutEffect(() => {
    store.set({ [name]: true })
    return () => store.set({ [name]: false })
  }, [store, name])
}

/** Lists a part in core's state while it shows, like a group that has a label, if core keeps that list. */
function useListed(handle: Handle, field: string, key: string) {
  const store = storeOf(handle)
  React.useLayoutEffect(() => {
    if (!(field in store.get())) {
      return
    }
    const edit = (change: (keys: string[]) => string[]) =>
      store.set({ [field]: change(store.get()[field]) })
    edit((keys) => [...keys, key])
    return () => edit((keys) => keys.filter((name) => name !== key))
  }, [store, field, key])
}

/** The screen's height above the keyboard. */
function useVisibleHeight(height: number) {
  const [top, setTop] = React.useState<number>()
  React.useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", (event) =>
      setTop(event.endCoordinates.screenY)
    )
    const hidden = Keyboard.addListener("keyboardDidHide", () =>
      setTop(undefined)
    )
    return () => {
      shown.remove()
      hidden.remove()
    }
  }, [])
  return Math.min(height, top ?? height)
}

type Spot = {
  x: number
  y: number
  side: "top" | "right" | "bottom" | "left"
  maxWidth: number
  maxHeight: number
  width: number
  frame: number
  // The middle of the anchor, from the popup's own left and top.
  arrowX: number
  arrowY: number
}

const clamp = (value: number, padding: number, size: number) =>
  Math.min(Math.max(value, padding), Math.max(padding, size - padding))

const SpotContext = createContext<Spot | null>(null)

const sameSpot = (a: Spot | null, b: Spot) =>
  !!a && (Object.keys(b) as (keyof Spot)[]).every((key) => a[key] === b[key])

function Placed({
  anchor,
  placement,
  matchWidth,
  follows,
  children,
  ...props
}: ViewProps & {
  anchor: () => Anchor | null | undefined
  placement: Placement
  matchWidth?: boolean
  /** Moves with its anchor, which can scroll while the page stays usable. */
  follows?: boolean
}) {
  const box = React.useRef<HostInstance>(null)
  const window = useWindowDimensions()
  const height = useVisibleHeight(window.height)
  const [spot, setSpot] = React.useState<Spot | null>(null)
  const [minWidth, setMinWidth] = React.useState<number>()
  const {
    side = "bottom",
    align = "center",
    sideOffset = 4,
    alignOffset = 0,
    collisionPadding = 8,
    arrowPadding = 6,
    covers = false,
  } = placement
  const place = () => {
    const at = rectOf(anchor())
    const size = rectOf(box.current)
    const frame = rectOf(box.current?.parentElement as Anchor | null)
    const placed = computePlacement(
      at,
      size,
      { x: 0, y: 0, width: window.width, height },
      {
        // Kept while it's open, so a list that gets shorter stays on its side.
        side: spot?.side ?? side,
        align,
        sideOffset: covers ? -at.height : sideOffset,
        alignOffset,
        collisionPadding,
        rtl: I18nManager.isRTL,
      }
    )
    const next = {
      x: placed.x - frame.x,
      y: placed.y - frame.y,
      side: placed.side,
      maxWidth: placed.available.width,
      maxHeight: placed.available.height,
      width: size.width,
      frame: frame.width,
      arrowX: clamp(at.x + at.width / 2 - placed.x, arrowPadding, size.width),
      arrowY: clamp(at.y + at.height / 2 - placed.y, arrowPadding, size.height),
    }
    setMinWidth(matchWidth ? at.width : undefined)
    setSpot((before) => (sameSpot(before, next) ? before : next))
  }
  React.useLayoutEffect(place, [
    window.width,
    height,
    side,
    align,
    sideOffset,
    alignOffset,
    collisionPadding,
  ])
  const latest = React.useRef({ anchor, place })
  React.useLayoutEffect(() => {
    latest.current = { anchor, place }
  })
  React.useEffect(() => {
    if (!follows) {
      return
    }
    let last = rectOf(latest.current.anchor())
    const check = () => {
      const now = rectOf(latest.current.anchor())
      if (now.x !== last.x || now.y !== last.y || now.width !== last.width) {
        last = now
        latest.current.place()
      }
      frame = requestAnimationFrame(check)
    }
    let frame = requestAnimationFrame(check)
    return () => cancelAnimationFrame(frame)
  }, [follows])
  // React Native swaps `left` and `right` in right to left, so it's placed from the start edge.
  const start = !spot
    ? 0
    : I18nManager.isRTL
      ? spot.frame - spot.x - spot.width
      : spot.x
  return (
    <SpotContext.Provider value={spot}>
      <View
        {...props}
        ref={box}
        onLayout={place}
        style={{
          position: "absolute",
          start,
          top: spot?.y ?? 0,
          minWidth,
          maxWidth: spot?.maxWidth,
          maxHeight: spot?.maxHeight,
          opacity: spot ? 1 : 0,
        }}
      >
        {children}
      </View>
    </SpotContext.Provider>
  )
}

type PopupProps = ReaderFocusProps & {
  handle: Handle
  /** The content's element, or null while the popup is closed. */
  element: React.ReactNode
  content: AnchorRef
  /** The popup's dim, behind the content. */
  backdrop?: React.ReactNode
  onDismiss: (reason: DismissReason, event: Event) => void
  animation?: ModalProps["animationType"]
  /** Moves the content in and out on its own, like a drawer's sheet. */
  wrap?: (content: React.ReactNode) => React.ReactNode
  /** Where the content sits when it isn't placed beside its trigger. */
  layout?: ViewStyle
  placement?: Placement
  matchWidth?: boolean
}

/** What a popup opens beside. */
const anchorIn = (handle: Handle, placement: Placement) => () =>
  (placement.anchor ? placement.anchor.current : anchorOf(handle)) as
    Anchor | null | undefined

/** Whether the popup is open, and its content, which stays while it animates out. */
function useShown(handle: Handle, element: React.ReactNode) {
  const { instance } = handle
  const mounted = React.useSyncExternalStore(
    instance.subscribe,
    () => (instance.get() as { mounted: boolean }).mounted
  )
  const open = mounted && !!element
  const [last, setLast] = React.useState(element)
  if (open && element !== last) {
    setLast(element)
  }
  return { open, shown: open ? element : last }
}

// Counts the popups a popup holds while iOS shows them.
const HoldContext = React.createContext<((by: 1 | -1) => void) | null>(null)

/**
 * Keeps a popup up on iOS until those inside it are gone. Two that leave at once, like a submenu and its
 * menu, can leave one behind that nobody sees and that takes every touch.
 */
function useStaysFor(open: boolean) {
  const hold = React.useContext(HoldContext)
  const [held, count] = React.useReducer(
    (sum: number, by: number) => sum + by,
    0
  )
  const shown = open || held > 0
  const isUp = React.useRef(false)
  const letGo = React.useCallback(() => {
    if (isUp.current) {
      isUp.current = false
      hold?.(-1)
    }
  }, [hold])
  React.useLayoutEffect(() => {
    if (shown && !isUp.current && Platform.OS === "ios") {
      isUp.current = true
      hold?.(1)
    }
  }, [shown, hold])
  React.useLayoutEffect(() => letGo, [letGo])
  React.useEffect(() => {
    // In case iOS never says it's gone.
    if (!shown && isUp.current) {
      const timer = setTimeout(letGo, 500)
      return () => clearTimeout(timer)
    }
  }, [shown, letGo])
  return { shown, count, letGo }
}

function PopupModal({
  handle,
  element,
  content,
  backdrop,
  onDismiss,
  animation = "none",
  layout,
  wrap = (content) => content,
  placement,
  matchWidth,
  initialFocus,
  finalFocus,
}: PopupProps) {
  const { open, shown } = useShown(handle, element)
  const stay = useStaysFor(open)
  const [host] = React.useState(createHost)
  const { Root } = useGestures()
  useOnTop(host, open)
  const restore = () =>
    moveReader(finalFocus ? finalFocus.current : returnTo(handle))
  const latestRestore = React.useRef(restore)
  React.useLayoutEffect(() => {
    latestRestore.current = restore
  })
  React.useEffect(() => {
    // Only iOS reports `onDismiss`. Elsewhere the popup is gone by the next frame.
    if (!open || Platform.OS === "ios") {
      return
    }
    return () => {
      requestAnimationFrame(() => latestRestore.current())
    }
  }, [open])
  const window = useWindowDimensions()
  const height = useVisibleHeight(window.height)
  const dismiss = (reason: DismissReason) => onDismiss(reason, pressEvent())
  const scope = {
    accessibilityViewIsModal: true,
    onAccessibilityEscape: () => dismiss("escape-key"),
  }
  return (
    <Modal
      visible={stay.shown}
      transparent
      animationType={animation}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        if (!host.back()) {
          dismiss(Platform.OS === "android" ? "back" : "escape-key")
        }
      }}
      onShow={() => focusFirst((initialFocus ?? content).current)}
      onDismiss={() => {
        stay.letGo()
        latestRestore.current()
      }}
    >
      <HoldContext.Provider value={stay.count}>
        <Hosted host={host}>
          <Root>
            {backdrop}
            <Pressable
              accessible={false}
              testID="ui-sdk-outside"
              style={StyleSheet.absoluteFill}
              onPress={(event) => {
                if (!host.took()) {
                  onDismiss("outside-press", pressEvent(event))
                }
              }}
            />
            {placement ? (
              <Placed
                {...scope}
                anchor={anchorIn(handle, placement)}
                placement={placement}
                matchWidth={matchWidth}
              >
                {shown}
              </Placed>
            ) : (
              <View
                {...scope}
                pointerEvents="box-none"
                style={[
                  styles.fill,
                  layout,
                  { marginBottom: window.height - height },
                ]}
              >
                {wrap(shown)}
              </View>
            )}
          </Root>
        </Hosted>
      </HoldContext.Provider>
    </Modal>
  )
}

type LayerProps = PopupProps & {
  placement: Placement
  /** Whether it takes the keyboard as it opens, unlike a tooltip, or a search whose field has it. */
  focuses?: boolean
}

/** A popup over the page that leaves it usable: the next touch outside closes the popup and still lands. */
function PopupLayer({
  host,
  ...props
}: LayerProps & { host: NonNullable<ReturnType<typeof useLayerHost>> }) {
  const { handle, element, animation = "none" } = props
  const { open, shown } = useShown(handle, element)
  const isReduced = useReducedMotion()
  const moves = animation !== "none" && !isReduced
  const [progress] = React.useState(() => new Animated.Value(0))
  const [isUp, setUp] = React.useState(open)
  if (open && !isUp) {
    setUp(true)
  }
  React.useLayoutEffect(() => {
    const animated = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: moves ? 150 : 0,
      useNativeDriver: true,
    })
    animated.start(({ finished }) => {
      if (finished && !open) {
        setUp(false)
      }
    })
    return () => animated.stop()
  }, [open, moves, progress])
  return isUp ? (
    <Portal host={host} kind="popup">
      <LayerContent
        {...props}
        host={host}
        open={open}
        shown={shown}
        progress={progress}
      />
    </Portal>
  ) : null
}

function LayerContent({
  host,
  open,
  shown,
  progress,
  handle,
  content,
  onDismiss,
  animation,
  placement,
  matchWidth,
  initialFocus,
  focuses = true,
}: LayerProps & {
  host: NonNullable<ReturnType<typeof useLayerHost>>
  open: boolean
  shown: React.ReactNode
  progress: Animated.Value
}) {
  const latest = React.useRef(onDismiss)
  React.useLayoutEffect(() => {
    latest.current = onDismiss
  })
  const [layer] = React.useState<Layer>(() => ({
    owns: (x, y) => isOnTrigger(handle, x, y),
    dismiss: (reason, event) => latest.current(reason, event),
  }))
  React.useEffect(
    () => (open ? host.open(layer) : undefined),
    [host, layer, open]
  )
  React.useEffect(() => {
    if (open && focuses) {
      focusFirst((initialFocus ?? content).current)
    }
  }, [open, focuses, initialFocus, content])
  const { height } = useWindowDimensions()
  const slide = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  })
  return (
    <Animated.View
      pointerEvents={open ? "box-none" : "none"}
      style={[
        StyleSheet.absoluteFill,
        animation === "slide"
          ? { transform: [{ translateY: slide }] }
          : { opacity: progress },
      ]}
    >
      <Placed
        follows
        anchor={anchorIn(handle, placement)}
        placement={placement}
        matchWidth={matchWidth}
        onAccessibilityEscape={() => onDismiss("escape-key", pressEvent())}
        onStartShouldSetResponderCapture={(event) => {
          host.touched(event, layer)
          return false
        }}
      >
        {shown}
      </Placed>
    </Animated.View>
  )
}

/** A popup that leaves the page usable where there's an overlay for it, and is a modal elsewhere. */
function Popup({ modal, ...props }: LayerProps & { modal?: boolean }) {
  const host = useLayerHost()
  return host && !modal ? (
    <PopupLayer host={host} {...props} />
  ) : (
    <PopupModal {...props} />
  )
}

const turns = { bottom: "0deg", left: "90deg", top: "180deg", right: "270deg" }

/** The style that puts an arrow, drawn pointing up, on the popup's edge, pointing at its anchor. */
function useArrowStyle() {
  const spot = React.useContext(SpotContext)
  const [size, setSize] = React.useState({ width: 0, height: 0 })
  const onLayout: ViewProps["onLayout"] = ({ nativeEvent: { layout } }) =>
    setSize({ width: layout.width, height: layout.height })
  if (!spot) {
    return { onLayout, style: styles.arrow }
  }
  const { side, arrowX, arrowY, width } = spot
  const x = arrowX - size.width / 2
  // Turned a quarter, its width and height trade places around its middle.
  const outside = -(size.width + size.height) / 2
  const start = (side === "right") !== I18nManager.isRTL
  const style: ViewStyle = {
    transform: [{ rotate: turns[side] }],
    ...(side === "top" || side === "bottom"
      ? {
          start: I18nManager.isRTL ? width - x - size.width : x,
          [side === "bottom" ? "top" : "bottom"]: -size.height,
        }
      : {
          top: arrowY - size.height / 2,
          [start ? "start" : "end"]: outside,
        }),
  }
  return { onLayout, style: [styles.arrow, style] }
}

/**
 * A trigger that can sit outside its popup, like one in a table row: it
 * connects to the instance `controller` names, or else to the nearest one,
 * and shows `fallback` until there is one.
 */
function Connected({
  primitive,
  controller,
  fallback,
  children,
}: {
  primitive: Primitive
  controller: object | undefined
  fallback: () => React.ReactNode
  children: React.ReactNode
}) {
  const nearest = useNearest(primitive)
  const handle = useControllerTarget(controller, nearest)
  if (!handle) {
    return fallback()
  }
  return controller ? (
    <HandleScope handle={handle} connected>
      {children}
    </HandleScope>
  ) : (
    children
  )
}

const styles = StyleSheet.create({
  arrow: { position: "absolute" },
  fill: { flex: 1 },
})

export { useControllerEntry } from "./controller-target"

export {
  anchorAt,
  type AnchorRef,
  Connected,
  type DismissReason,
  moveReader,
  type PlacementProps,
  Popup,
  PopupModal,
  type ReaderFocusProps,
  useArrowStyle,
  useFlag,
  useListed,
  useTrigger,
  useVisibleHeight,
}
