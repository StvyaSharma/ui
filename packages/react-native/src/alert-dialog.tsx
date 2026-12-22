import {
  alertDialog,
  type AlertDialogBackdropState,
  type AlertDialogCloseProps,
  type AlertDialogCloseState,
  type AlertDialogContentState,
  type AlertDialogOptions,
  type AlertDialogTriggerProps,
  type AlertDialogTriggerState,
} from "@ui-sdk/core/alert-dialog"
import type * as React from "react"
import type { ReaderFocusProps } from "./popup"
import { popupParts, type AnimationProps } from "./popup-parts"
import type { PartProps } from "./use-primitive"

const parts = popupParts(alertDialog, {
  animation: "fade",
  layout: { justifyContent: "center", padding: 24 },
})

/**
 * The props of `AlertDialog`.
 * @experimental
 */
type AlertDialogProps = Omit<
  AlertDialogOptions,
  "container" | "persistentElements"
> & { children?: React.ReactNode }

/**
 * A dialog that interrupts the user with something important and waits for an answer, like "Delete this
 * file?".
 * @experimental
 */
const AlertDialog = parts.Root as React.FC<AlertDialogProps>

/**
 * The button that opens the alert dialog. A trigger outside the alert dialog, like one per list row, connects through
 * `controller`.
 * @experimental
 */
const AlertDialogTrigger = parts.Trigger as React.FC<
  PartProps<"button", AlertDialogTriggerState> &
    Omit<AlertDialogTriggerProps, "shortcut">
>

/**
 * A dim behind the alert dialog, which fills the screen. Pressing it does nothing.
 * @experimental
 */
const AlertDialogBackdrop = parts.Backdrop as React.FC<
  PartProps<"view", AlertDialogBackdropState>
>

/**
 * The alert dialog itself, named by its title and described by its description. It opens in the middle of the
 * screen, over everything else in the app.
 * @experimental
 */
const AlertDialogContent = parts.Content as <Payload = unknown>(
  props: PartProps<"view", AlertDialogContentState<Payload>> &
    ReaderFocusProps &
    AnimationProps
) => React.ReactNode

/**
 * The alert dialog's title, which names it.
 * @experimental
 */
const AlertDialogTitle = parts.Title

/**
 * Describes the alert dialog while it's rendered.
 * @experimental
 */
const AlertDialogDescription = parts.Description

/**
 * A button that closes the alert dialog. An `action` runs first, and a Promise it returns keeps the alert dialog open
 * until it settles.
 * @experimental
 */
const AlertDialogClose = parts.Close as React.FC<
  PartProps<"button", AlertDialogCloseState> & AlertDialogCloseProps
>

export { createAlertDialogController } from "@ui-sdk/core/alert-dialog"
export type {
  AlertDialogBackdropState,
  AlertDialogCloseActionDetails,
  AlertDialogCloseProps,
  AlertDialogCloseState,
  AlertDialogContentState,
  AlertDialogController,
  AlertDialogOpenChangeReason,
  AlertDialogOptions,
  AlertDialogPayloadChangeReason,
  AlertDialogPrimitive,
  AlertDialogTriggerProps,
  AlertDialogTriggerState,
} from "@ui-sdk/core/alert-dialog"

export {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  type AlertDialogProps,
  AlertDialogTitle,
  AlertDialogTrigger,
}
