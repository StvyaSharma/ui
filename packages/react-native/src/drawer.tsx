import type {
  DialogCloseProps,
  DialogCloseState,
  DialogTriggerState,
} from "@ui-sdk/core/dialog"
import {
  drawer,
  type DrawerBackdropState,
  type DrawerContentState,
  type DrawerHandleState,
  type DrawerOptions,
  type DrawerTriggerProps,
} from "@ui-sdk/core/drawer"
import * as React from "react"
import { createContext } from "./contexts"
import { DrawerSheet } from "./drawer-sheet"
import { useGestures } from "./gestures-context"
import type { ReaderFocusProps } from "./popup"
import { popupParts, type AnimationProps } from "./popup-parts"
import {
  useHandle,
  usePart,
  type PartProps,
  type PrimitiveHandle,
} from "./use-primitive"

const SheetContext = createContext<
  Pick<DrawerOptions, "side" | "snapPoints" | "dismissible">
>({})

const parts = popupParts(drawer, {
  animation: "fade",
  wrap: (content) => <Sheet>{content}</Sheet>,
  // Android's back steps the drawer down a snap point before it closes it.
  intercept(popup, reason, event) {
    const handle = popup as unknown as PrimitiveHandle<typeof drawer>
    if (reason !== "back" || handle.instance.get().snapIndex <= 0) {
      return false
    }
    handle.api.internal.stepHandle("collapse", "back", event)
    return true
  },
})

function Sheet({ children }: { children: React.ReactNode }) {
  const handle = useHandle(drawer)
  const { Sheet: Drawn = DrawerSheet } = useGestures()
  return (
    <Drawn handle={handle} {...React.useContext(SheetContext)}>
      {children}
    </Drawn>
  )
}

/**
 * The props of `Drawer`.
 * @experimental
 */
type DrawerProps = Omit<
  DrawerOptions,
  | "container"
  | "driver"
  | "expandOnScroll"
  | "modal"
  | "modalAbove"
  | "persistentElements"
  | "physics"
  | "preventEdgeSwipe"
  | "themeColor"
> & { children?: React.ReactNode }

/**
 * A dialog presented as a sheet that slides in from an edge. Put its trigger, backdrop and content inside.
 * @experimental
 */
function Drawer(props: DrawerProps) {
  const { side, snapPoints, dismissible } = props
  const sheet = React.useMemo(
    () => ({ side, snapPoints, dismissible }),
    [side, snapPoints, dismissible]
  )
  return (
    <SheetContext.Provider value={sheet}>
      <parts.Root {...props} />
    </SheetContext.Provider>
  )
}

/**
 * The button that opens the drawer. A trigger outside the drawer, like one per list row, connects through
 * `controller`.
 * @experimental
 */
const DrawerTrigger = parts.Trigger as React.FC<
  PartProps<"button", DialogTriggerState> & Omit<DrawerTriggerProps, "shortcut">
>

/**
 * A dim behind the drawer, which fills the screen.
 * @experimental
 */
const DrawerBackdrop = parts.Backdrop as React.FC<
  PartProps<"view", DrawerBackdropState>
>

/**
 * The sheet itself, a dialog. A finger drags it between its snap points, or off its edge to close it. A
 * `ScrollView` inside scrolls instead, so leave some room above it to drag by.
 * @experimental
 */
const DrawerContent = parts.Content as <Payload = unknown>(
  props: PartProps<"view", DrawerContentState<Payload>> &
    ReaderFocusProps &
    AnimationProps
) => React.ReactNode

/**
 * The grabber. Pressing it moves to the next snap point. Name it, like `aria-label="Resize"`.
 * @experimental
 */
function DrawerHandle(props: PartProps<"button", DrawerHandleState>) {
  return usePart(drawer, "handle", {}, props, "button")
}

/**
 * The drawer's title, which names it.
 * @experimental
 */
const DrawerTitle = parts.Title

/**
 * Describes the drawer while it's rendered.
 * @experimental
 */
const DrawerDescription = parts.Description

/**
 * A button that closes the drawer. An `action` runs first, and a Promise it returns keeps the drawer open
 * until it settles.
 * @experimental
 */
const DrawerClose = parts.Close as React.FC<
  PartProps<"button", DialogCloseState> & DialogCloseProps
>

export { createDrawerController } from "@ui-sdk/core/drawer"
export type {
  DrawerApi,
  DrawerBackdropState,
  DrawerContentState,
  DrawerController,
  DrawerDismissAttemptDetails,
  DrawerDismissReason,
  DrawerHandleState,
  DrawerOpenChangeReason,
  DrawerOptions,
  DrawerPayloadChangeReason,
  DrawerPrimitive,
  DrawerSide,
  DrawerSnapPointChangeReason,
  DrawerTriggerProps,
  SnapPoint,
} from "@ui-sdk/core/drawer"

export {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHandle,
  type DrawerProps,
  DrawerTitle,
  DrawerTrigger,
}
