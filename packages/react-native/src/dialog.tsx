import {
  dialog,
  type DialogBackdropState,
  type DialogCloseProps,
  type DialogCloseState,
  type DialogContentState,
  type DialogOptions,
  type DialogTriggerProps,
  type DialogTriggerState,
} from "@ui-sdk/core/dialog"
import type * as React from "react"
import type { ReaderFocusProps } from "./popup"
import { popupParts, type AnimationProps } from "./popup-parts"
import type { PartProps } from "./use-primitive"

const parts = popupParts(dialog, {
  animation: "fade",
  layout: { justifyContent: "center", padding: 24 },
})

/**
 * The props of `Dialog`.
 * @experimental
 */
type DialogProps = Omit<
  DialogOptions,
  "container" | "modal" | "persistentElements" | "presentation"
> & { children?: React.ReactNode }

/**
 * A window over the app that asks for the user's attention. Put its trigger, backdrop and content inside.
 * @experimental
 */
const Dialog = parts.Root as React.FC<DialogProps>

/**
 * The button that opens the dialog. A trigger outside the dialog, like one per list row, connects through
 * `controller`.
 * @experimental
 */
const DialogTrigger = parts.Trigger as React.FC<
  PartProps<"button", DialogTriggerState> & Omit<DialogTriggerProps, "shortcut">
>

/**
 * A dim behind the dialog, which fills the screen.
 * @experimental
 */
const DialogBackdrop = parts.Backdrop as React.FC<
  PartProps<"view", DialogBackdropState>
>

/**
 * The dialog itself, named by its title and described by its description. It opens in the middle of the
 * screen, over everything else in the app.
 * @experimental
 */
const DialogContent = parts.Content as <Payload = unknown>(
  props: PartProps<"view", DialogContentState<Payload>> &
    ReaderFocusProps &
    AnimationProps
) => React.ReactNode

/**
 * The dialog's title, which names it.
 * @experimental
 */
const DialogTitle = parts.Title

/**
 * Describes the dialog while it's rendered.
 * @experimental
 */
const DialogDescription = parts.Description

/**
 * A button that closes the dialog. An `action` runs first, and a Promise it returns keeps the dialog open
 * until it settles.
 * @experimental
 */
const DialogClose = parts.Close as React.FC<
  PartProps<"button", DialogCloseState> & DialogCloseProps
>

export { createDialogController } from "@ui-sdk/core/dialog"
export type {
  DialogBackdropState,
  DialogCloseActionDetails,
  DialogCloseProps,
  DialogCloseState,
  DialogContentState,
  DialogController,
  DialogOpenChangeReason,
  DialogOptions,
  DialogPayloadChangeReason,
  DialogPrimitive,
  DialogTriggerProps,
  DialogTriggerState,
} from "@ui-sdk/core/dialog"

export {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  type DialogProps,
  DialogTitle,
  DialogTrigger,
}
