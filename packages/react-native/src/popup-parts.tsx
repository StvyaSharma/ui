import type { Primitive } from "@ui-sdk/core"
import * as React from "react"
import { StyleSheet, type ModalProps, type ViewStyle } from "react-native"
import { createContext } from "./contexts"
import {
  Connected,
  Popup,
  PopupModal,
  useArrowStyle,
  useControllerEntry,
  useFlag,
  useListed,
  useTrigger,
  type DismissReason,
  type PlacementProps,
  type ReaderFocusProps,
} from "./popup"
import { mergeRefs } from "./render-element"
import {
  HandleScope,
  renderElement,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
  type PrimitiveHandle,
} from "./use-primitive"

type Handle = PrimitiveHandle<Primitive>
type AnyProps = Record<string, any>
type Hide = (request: { reason: DismissReason; event: Event }) => unknown

/** How the content comes and goes. */
type AnimationProps = {
  /** The system animation the popup opens and closes with. */
  animation?: ModalProps["animationType"]
}

// The props of a part that sits beside the content in the app's tree and
// renders in the content's modal, like a backdrop.
function createPropsStore() {
  let props: AnyProps | null = null
  const listeners = new Set<() => void>()
  return {
    get: () => props,
    set(next: AnyProps | null) {
      props = next
      listeners.forEach((listener) => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

const BackdropContext = createContext<ReturnType<
  typeof createPropsStore
> | null>(null)

const noBackdrop = createPropsStore()

const hideOf = (handle: Handle) => {
  const { internal } = handle.api as {
    internal: { hide?: Hide; control: { hide: Hide } }
  }
  return internal.hide ?? internal.control.hide
}

/** The button that opens a popup, for a component's `Trigger` part. */
function popupTrigger(primitive: Primitive) {
  function Trigger({ controller, ...props }: AnyProps) {
    const {
      disabled,
      focusableWhenDisabled: _,
      payload: _payload,
      render,
      ...rest
    } = props
    // Until the popup it names mounts, a trigger outside the popup is a plain button.
    const unconnected = () =>
      renderElement("button", { disabled, ...rest }, render, {
        open: false,
        disabled: !!disabled,
      })
    return (
      <Connected
        primitive={primitive}
        controller={controller}
        fallback={unconnected}
      >
        <TriggerPart {...props} />
      </Connected>
    )
  }

  function TriggerPart({
    disabled,
    focusableWhenDisabled,
    payload,
    onPress,
    ...props
  }: AnyProps) {
    const handle = useHandle(primitive)
    const trigger = useTrigger(handle, onPress)
    const id = React.useId()
    // A menu is named by the trigger that opened it.
    useListed(handle, "triggers", id)
    return usePart(
      handle,
      "trigger",
      { id, disabled, focusableWhenDisabled, payload } as {},
      {
        ...props,
        ref: props.ref ? mergeRefs(props.ref, trigger.ref) : trigger.ref,
        onPress: trigger.onPress,
      } as PartProps<"button">,
      "button"
    )
  }

  return Trigger
}

/**
 * The parts Dialog, Alert Dialog, Popover and Drawer share, over their own
 * primitive. Each names the props its own parts take as it exports them.
 */
function popupParts(
  source: unknown,
  defaults: {
    animation: ModalProps["animationType"]
    layout?: ViewStyle
    placement?: PlacementProps
    wrap?: (content: React.ReactNode) => React.ReactNode
    /** Leaves the page usable unless its `modal` option is set, where there's an overlay. */
    floats?: boolean
    /** Takes a dismissal over, like a drawer that steps down first. */
    intercept?: (handle: Handle, reason: DismissReason, event: Event) => boolean
  }
) {
  const primitive = source as Primitive

  function Root({
    children,
    ...options
  }: AnyProps & { children?: React.ReactNode }) {
    const handle = usePrimitive(primitive, options as {})
    useControllerEntry(options.controller, handle)
    const [store] = React.useState(createPropsStore)
    return (
      <HandleScope handle={handle}>
        <BackdropContext.Provider value={store}>
          {children}
        </BackdropContext.Provider>
      </HandleScope>
    )
  }

  const Trigger = popupTrigger(primitive)

  function Backdrop(props: PartProps<"view", any>) {
    const store = React.useContext(BackdropContext)
    React.useLayoutEffect(() => {
      store?.set(props)
    })
    React.useLayoutEffect(() => () => store?.set(null), [store])
    return null
  }

  function BackdropPart({ style, ...props }: PartProps<"view", any>) {
    return usePart(primitive, "backdrop", {}, {
      ...props,
      style: (state: unknown) => [
        StyleSheet.absoluteFill,
        typeof style === "function" ? style(state) : style,
      ],
    } as PartProps<"view">)
  }

  function Content({
    side,
    align,
    sideOffset,
    alignOffset,
    collisionPadding,
    arrowPadding,
    anchor,
    initialFocus,
    finalFocus,
    animation = defaults.animation,
    ...props
  }: PartProps<"view", any> &
    PlacementProps &
    ReaderFocusProps &
    AnimationProps) {
    const handle = useHandle(primitive)
    const content = React.useRef(null)
    const store = React.useContext(BackdropContext) ?? noBackdrop
    const backdrop = React.useSyncExternalStore(store.subscribe, store.get)
    const element = usePart(
      handle,
      "content",
      {},
      popupContent(
        props,
        content,
        defaults.layout && styles.centered
      ) as PartProps<"view">
    )
    const { placement } = defaults
    const popup = {
      handle,
      element,
      content,
      onDismiss(reason: DismissReason, event: Event) {
        if (!defaults.intercept?.(handle, reason, event)) {
          hideOf(handle)({ reason, event })
        }
      },
      animation,
      initialFocus,
      finalFocus,
    }
    const beside = placement && {
      side: side ?? placement.side,
      align: align ?? placement.align,
      sideOffset,
      alignOffset,
      collisionPadding,
      arrowPadding,
      anchor,
    }
    return beside && defaults.floats ? (
      <Popup
        {...popup}
        placement={beside}
        modal={!!(handle.instance.get() as { modal?: unknown }).modal}
      />
    ) : (
      <PopupModal
        {...popup}
        backdrop={backdrop && <BackdropPart {...backdrop} />}
        wrap={defaults.wrap}
        layout={defaults.layout}
        placement={beside}
      />
    )
  }

  function Title(props: PartProps<"text">) {
    const handle = useHandle(primitive)
    useFlag(handle, "titled")
    return usePart(handle, "title", {}, { role: "heading", ...props }, "text")
  }

  function Description(props: PartProps<"text">) {
    const handle = useHandle(primitive)
    useFlag(handle, "described")
    return usePart(handle, "description", {}, props, "text")
  }

  function Close({ action, value, ...props }: AnyProps) {
    const id = React.useId()
    return usePart(
      primitive,
      "close",
      { id, action, value } as {},
      props as PartProps<"button">,
      "button"
    )
  }

  function Arrow(props: PartProps<"view", any>) {
    return usePart(primitive, "arrow", {}, useArrowProps(props))
  }

  return {
    Root,
    Trigger,
    Backdrop,
    Content,
    Title,
    Description,
    Close,
    Arrow,
  }
}

/** A popup content's props, with the ref its modal reads and a size that gives way to the screen's. */
function popupContent(
  props: PartProps<"view", any>,
  content: React.RefObject<any>,
  base?: ViewStyle
) {
  const { style } = props
  return {
    ...props,
    ref: props.ref ? mergeRefs(props.ref, content) : content,
    style: (state: unknown) => [
      styles.content,
      base,
      typeof style === "function" ? style(state) : style,
    ],
  } as PartProps<"view", any>
}

function useArrowProps({ style, onLayout, ...props }: PartProps<"view", any>) {
  const arrow = useArrowStyle()
  return {
    ...props,
    onLayout: ((event) => {
      arrow.onLayout?.(event)
      onLayout?.(event)
    }) as PartProps<"view">["onLayout"],
    style: (state: unknown) => [
      arrow.style,
      typeof style === "function" ? style(state) : style,
    ],
  } as PartProps<"view">
}

const styles = StyleSheet.create({
  centered: { alignSelf: "center", width: "100%" },
  content: { flexShrink: 1 },
})

export {
  type AnimationProps,
  createPropsStore,
  popupContent,
  popupParts,
  popupTrigger,
  useArrowProps,
}
