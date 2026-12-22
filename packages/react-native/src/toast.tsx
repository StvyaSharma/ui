import type { ToastRegionInternalOptions } from "@ui-sdk/core/renderer"
import {
  createToaster as createCoreToaster,
  toast as coreToast,
  toastRegion,
  type Toast as ToastData,
  type ToastActionProps,
  type ToastButtonState,
  type ToastCloseProps,
  type ToastItem,
  type ToastRegionOptions,
  type ToastRegionState,
  type ToastState,
  type Toaster,
} from "@ui-sdk/core/toast"
import * as React from "react"
import { AppState, StyleSheet, type ViewStyle } from "react-native"
import { createContext } from "./contexts"
import { useGestures } from "./gestures-context"
import { Portal, useTopHost } from "./layers"
import { pressEvent } from "./press-event"
import { ResponderSwipe } from "./toast-swipe"
import {
  usePart,
  usePrimitive,
  type PartProps,
  type PrimitiveHandle,
} from "./use-primitive"

const ToastContext = createContext<{
  region: PrimitiveHandle<typeof toastRegion>
  toast: ToastData<React.ReactNode>
} | null>(null)

function useToast(part: string) {
  const context = React.useContext(ToastContext)
  if (!context) {
    throw new Error(`${part} must be used inside <Toast>, in a <ToastRegion>.`)
  }
  return context
}

/**
 * Props for `ToastRegion`.
 * @experimental
 */
type ToastRegionProps = Omit<PartProps<"view", ToastRegionState>, "children"> &
  Omit<
    ToastRegionOptions,
    "pauseOnHover" | "pauseOnWindowBlur" | "shortcut"
  > & {
    /** Renders each toast, usually with `Toast` and its parts. Without it, each toast renders its title, description, action and cancel button. */
    children?: (
      toast: ToastData<React.ReactNode>,
      item: ToastItem<React.ReactNode>
    ) => React.ReactNode
  }

/**
 * Shows a toaster's toasts, over an open dialog too. Place it once, last in the app's root view, which it
 * covers without taking its touches, or anywhere in an `OverlayRoot`.
 * @experimental
 */
function ToastRegion({
  toaster,
  side,
  align,
  maxVisible,
  expanded,
  pendingAnnouncement,
  debug,
  children,
  style,
  "aria-label": label,
  ...props
}: ToastRegionProps) {
  const region = usePrimitive(toastRegion, {
    toaster,
    side,
    align,
    maxVisible,
    expanded,
    pendingAnnouncement,
    debug,
    placed: true,
    label,
  } satisfies ToastRegionInternalOptions)
  const { api } = region
  React.useEffect(() => api.internal.connect(), [api])
  React.useEffect(() => {
    const listener = AppState.addEventListener("change", (state) =>
      state === "active" ? api.resume("page-hide") : api.pause("page-hide")
    )
    return () => listener.remove()
  }, [api])
  const list = (state: ToastRegionState) =>
    state.toasts.map((item: ToastItem) => {
      const toast = item.toast as ToastData<React.ReactNode>
      return (
        <ToastContext.Provider key={toast.id} value={{ region, toast }}>
          {children ? (
            children(toast, item as ToastItem<React.ReactNode>)
          ) : (
            <DataToast toast={toast} />
          )}
        </ToastContext.Provider>
      )
    })
  const host = useTopHost()
  const element = usePart(
    region,
    "region",
    {},
    {
      pointerEvents: "box-none",
      ...props,
      style: (state) => [
        styles.region,
        state.side === "top" ? styles.top : styles.bottom,
        aligned[state.align],
        typeof style === "function" ? style(state) : style,
      ],
      children: list,
    }
  )
  return host ? (
    <Portal host={host} kind="toast">
      {element}
    </Portal>
  ) : (
    element
  )
}

function DataToast({ toast }: { toast: ToastData<React.ReactNode> }) {
  return (
    <Toast>
      <ToastTitle />
      <ToastDescription />
      <ToastAction />
      {toast.cancel && (
        <ToastClose action={toast.cancel.onCancel}>
          {toast.cancel.label}
        </ToastClose>
      )}
    </Toast>
  )
}

/**
 * One toast. Swipe it toward the region's side to dismiss it. A screen reader dismisses it with its escape
 * gesture.
 * @experimental
 */
function Toast(props: PartProps<"view", ToastState>) {
  const { region, toast } = useToast("Toast")
  const { api } = region
  const { id, dismissible } = toast
  const { Swipe = ResponderSwipe } = useGestures()
  const element = usePart(
    region,
    "root",
    { id },
    {
      ...props,
      onAccessibilityEscape() {
        props.onAccessibilityEscape?.()
        if (dismissible !== false) {
          api.internal.close(id, "escape-key", pressEvent())
        }
      },
    }
  )
  return (
    element && (
      <Swipe region={region} id={id} isDismissible={dismissible !== false}>
        {element}
      </Swipe>
    )
  )
}

/**
 * The toast's title. Renders the toast's `title` when it has no children, and nothing when it has neither.
 * @experimental
 */
function ToastTitle({ children, ...props }: PartProps<"text">) {
  const { toast } = useToast("ToastTitle")
  const content = children ?? toast.title
  return content == null ? null : (
    <TextPart text="title" {...props}>
      {content}
    </TextPart>
  )
}

/**
 * The toast's description. Renders the toast's `description` when it has no children, and nothing when it has neither.
 * @experimental
 */
function ToastDescription({ children, ...props }: PartProps<"text">) {
  const { toast } = useToast("ToastDescription")
  const content = children ?? toast.description
  return content == null ? null : (
    <TextPart text="description" {...props}>
      {content}
    </TextPart>
  )
}

function TextPart({
  text,
  ...props
}: PartProps<"text"> & { text: "title" | "description" }) {
  const { region, toast } = useToast("ToastTitle")
  return usePart(region, text, { id: toast.id }, props, "text")
}

/**
 * The toast's action, like Undo. Renders the toast's `action` label when it has no children. A Promise from its
 * handler keeps the toast open and the button pending.
 * @experimental
 */
function ToastAction(
  props: PartProps<"button", ToastButtonState> & ToastActionProps
) {
  const { toast } = useToast("ToastAction")
  return toast.action || props.onAction ? <ActionPart {...props} /> : null
}

function ActionPart({
  onAction,
  dismiss,
  children,
  ...props
}: PartProps<"button", ToastButtonState> & ToastActionProps) {
  const { region, toast } = useToast("ToastAction")
  const part = { id: React.useId(), toast: toast.id, onAction, dismiss }
  return usePart(
    region,
    "action",
    part,
    { ...props, children: children ?? toast.action?.label },
    "button"
  )
}

/**
 * Closes the toast. With an `action`, runs it first, and a returned Promise keeps the toast open until it settles.
 * @experimental
 */
function ToastClose({
  action,
  ...props
}: PartProps<"button", ToastButtonState> & ToastCloseProps) {
  const { region, toast } = useToast("ToastClose")
  const part = { id: React.useId(), toast: toast.id, action }
  return usePart(region, "close", part, props, "button")
}

/**
 * Shows a toast from anywhere: `toast("Saved")`, `toast.success(...)`,
 * `toast.promise(save(), { loading, success, error })`.
 * @experimental
 */
const toast = coreToast as Toaster<React.ReactNode>

/**
 * Creates a queue of toasts and the function that adds to it, for a second
 * region with its own toasts. Pass it to that region as `toaster`.
 * @experimental
 */
const createToaster = createCoreToaster as <Content = React.ReactNode>(
  options?: Parameters<typeof createCoreToaster>[0]
) => Toaster<Content>

const styles = StyleSheet.create({
  bottom: { bottom: 0 },
  region: { position: "absolute", start: 0, end: 0 },
  top: { top: 0 },
})

const aligned: Record<"start" | "center" | "end", ViewStyle> = {
  center: { alignItems: "center" },
  end: { alignItems: "flex-end" },
  start: { alignItems: "flex-start" },
}

export type {
  Toast as ToastData,
  ToastAction as ToastActionData,
  ToastActionDetails,
  ToastActionProps,
  ToastButtonState,
  ToastCancel,
  ToastCloseProps,
  ToastDismissDetails,
  ToastDismissReason,
  Toaster,
  ToastItem,
  ToastOptions,
  ToastPauseReason,
  ToastRegionOptions,
  ToastRegionPrimitive,
  ToastRegionState,
  ToastState,
  ToastType,
} from "@ui-sdk/core/toast"

export {
  createToaster,
  toast,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  type ToastRegionProps,
  ToastTitle,
}
