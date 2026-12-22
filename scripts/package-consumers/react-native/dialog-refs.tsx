// A strict app's refs, style functions and change details, from the packed declarations.
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@ui-sdk/react-native/dialog"
import { createParts } from "@ui-sdk/react-native/primitive"
import { switchPrimitive } from "@ui-sdk/core/switch"
import { Field, FieldControl } from "@ui-sdk/react-native/field"
import * as React from "react"
import type { HostInstance, TextInputInstance } from "react-native"

const { Root: Toggle } = createParts(switchPrimitive, { root: "button" })

function Example() {
  const name = React.useRef<TextInputInstance>(null)
  const row = React.useRef<HostInstance>(null)
  return (
    <Dialog
      onOpenChange={(open, details) => {
        if (!open && details.reason === "outside-press") {
          details.cancel()
        }
      }}
    >
      <DialogTrigger style={(state) => ({ opacity: state.open ? 0.5 : 1 })} />
      <DialogContent initialFocus={name} finalFocus={row}>
        <Field>
          <FieldControl ref={name} />
        </Field>
        <Toggle defaultChecked />
      </DialogContent>
    </Dialog>
  )
}

export { Example }
