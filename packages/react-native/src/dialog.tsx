import type { NativePressableProps as PressableProps } from "./native-props"
import { pressHandler } from "./events"
import * as React from "react"
import {
  Modal,
  Platform,
  Pressable,
  View,
  Text,
  type TextProps,
  type ModalProps,
} from "react-native"
import type { InteractionDetails } from "@ui-sdk/core/native"
import { focusNative, useInteraction } from "./primitive"

const DialogContext = React.createContext<{
  open: boolean
  trigger: React.RefObject<View | null>
  title: React.RefObject<Text | null>
  registerTrigger: (element: View | null) => void
  registerTitle: (element: Text | null) => void
  change: (open: boolean, reason: "press" | "dismiss", event?: unknown) => void
} | null>(null)

function useDialog() {
  const context = React.useContext(DialogContext)
  if (!context) {
    throw new Error("Dialog parts must be inside Dialog.")
  }
  return context
}

/** Owns native modal state and the trigger that receives focus on return. @experimental */
function Dialog({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  /** Controls modal visibility. */
  open?: boolean
  /** Opens the modal on its first mount. */
  defaultOpen?: boolean
  /** May cancel opening, Escape, or platform dismissal. */
  onOpenChange?: (open: boolean, details: InteractionDetails) => void
  /** The trigger and modal content. */
  children?: React.ReactNode
}) {
  const trigger = React.useRef<View | null>(null)
  const title = React.useRef<Text | null>(null)
  const interaction = useInteraction(
    { value: open, defaultValue: defaultOpen, onValueChange: onOpenChange },
    false
  )
  return (
    <DialogContext
      value={{
        open: interaction.value,
        trigger,
        title,
        registerTrigger: (element) => {
          trigger.current = element
        },
        registerTitle: (element) => {
          title.current = element
        },
        change: (value, reason, event) => {
          interaction.change(value, { reason, event })
        },
      }}
    >
      {children}
    </DialogContext>
  )
}

/** Opens the native modal and records the return-focus target. @experimental */
function DialogTrigger({
  onPress,
  ref,
  ...props
}: PressableProps & { ref?: React.Ref<View> }) {
  const context = useDialog()
  return (
    <Pressable
      {...props}
      ref={(element) => {
        context.registerTrigger(element)
        if (typeof ref === "function") {
          return ref(element)
        }
        if (ref) {
          ref.current = element
        }
      }}
      accessible
      accessibilityRole="button"
      accessibilityState={{
        expanded: context.open,
        disabled: !!props.disabled,
      }}
      onPress={pressHandler(onPress, (event) =>
        context.change(true, "press", event)
      )}
    />
  )
}

/**
 * Uses a native Modal for background isolation and platform Back handling.
 * Give content a label and an accessible initial focus target.
 * @experimental
 */
function DialogContent({
  initialFocusRef,
  returnFocusRef,
  onShow,
  onDismiss,
  children,
  ...props
}: Omit<ModalProps, "visible" | "onRequestClose"> & {
  /** Receives screen reader focus once the modal is shown. */
  initialFocusRef?: React.RefObject<View | null>
  /** Overrides the trigger as the target after dismissal. */
  returnFocusRef?: React.RefObject<View | null>
}) {
  const context = useDialog()
  const wasOpen = React.useRef(context.open)
  React.useEffect(() => {
    const closed = wasOpen.current && !context.open
    wasOpen.current = context.open
    if (closed && Platform.OS === "android") {
      const frame = requestAnimationFrame(() =>
        focusNative(returnFocusRef ?? context.trigger)
      )
      return () => cancelAnimationFrame(frame)
    }
  }, [context.open, context.trigger, returnFocusRef])
  return (
    <Modal
      {...props}
      visible={context.open}
      onRequestClose={() => context.change(false, "dismiss")}
      onShow={(event) => {
        onShow?.(event)
        focusNative(initialFocusRef ?? context.title)
      }}
      onDismiss={() => {
        onDismiss?.()
        if (!context.open) {
          focusNative(returnFocusRef ?? context.trigger)
        }
      }}
    >
      <View
        accessible={false}
        accessibilityViewIsModal
        onAccessibilityEscape={() => context.change(false, "dismiss")}
        style={{ flex: 1 }}
      >
        {children}
      </View>
    </Modal>
  )
}

/** A heading inside the modal; a separate label names DialogContent. @experimental */
function DialogTitle({ ref, ...props }: TextProps & { ref?: React.Ref<Text> }) {
  const context = useDialog()
  return (
    <Text
      {...props}
      ref={(element) => {
        context.registerTitle(element)
        if (typeof ref === "function") {
          return ref(element)
        }
        if (ref) {
          ref.current = element
        }
      }}
      accessible
      accessibilityRole="header"
    />
  )
}

/** Supporting text inside the modal. @experimental */
function DialogDescription(props: TextProps) {
  return <Text {...props} accessible={props.accessible ?? true} />
}

/** Closes the modal through the same cancellable state transition. @experimental */
function DialogClose({ onPress, ...props }: PressableProps) {
  const context = useDialog()
  return (
    <Pressable
      {...props}
      accessible
      accessibilityRole="button"
      onPress={pressHandler(onPress, (event) =>
        context.change(false, "press", event)
      )}
    />
  )
}

export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
}
