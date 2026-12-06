import * as React from "react"
import { Text, View } from "react-native"
import {
  Checkbox,
  Dialog,
  DialogContent,
  DialogTitle,
  Input,
  Slider,
} from "@ui-sdk/react-native"

const checkbox = React.createRef<View>()
const field = (
  <Input
    accessibilityLabel="Name"
    onValueChange={(value) => {
      value.toUpperCase()
    }}
  />
)
const toggle = (
  <Checkbox
    ref={checkbox}
    accessibilityLabel="Terms"
    onCheckedChange={(checked) => {
      checked === "indeterminate"
    }}
  />
)
const slider = (
  <Slider
    accessibilityLabel="Volume"
    onValueChange={(value) => {
      value.toFixed(1)
    }}
  />
)
const dialog = (
  <Dialog>
    <DialogContent>
      <DialogTitle>Confirm</DialogTitle>
      <Text>Continue?</Text>
    </DialogContent>
  </Dialog>
)

export { field, toggle, slider, dialog }
