import * as React from "react"
import { View } from "react-native"
import {
  toggleNativeDisclosure,
  type InteractionOptions,
  type InteractionDetails,
} from "@ui-sdk/core/native"
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
} from "./collapsible"
import type { NativeViewProps } from "./native-props"
import { useInteraction } from "./primitive"

const AccordionContext = React.createContext<{
  values: readonly string[]
  disabled: boolean
  toggle: (value: string, details: InteractionDetails) => void
} | null>(null)

/** Owns the expanded items of a native accordion. @experimental */
function Accordion({
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  readOnly,
  multiple = false,
  ...props
}: NativeViewProps &
  InteractionOptions<readonly string[]> & {
    /** Allows several items to stay expanded; defaults to false. */
    multiple?: boolean
  }) {
  const interaction = useInteraction(
    { value, defaultValue, onValueChange, disabled, readOnly },
    [] as readonly string[]
  )
  return (
    <AccordionContext
      value={{
        values: interaction.value,
        disabled,
        toggle: (item, details) => {
          interaction.change(
            toggleNativeDisclosure(interaction.value, item, multiple),
            details
          )
        },
      }}
    >
      <View {...props} accessible={false} />
    </AccordionContext>
  )
}

/** A controlled disclosure belonging to the nearest accordion. @experimental */
function AccordionItem({
  value,
  disabled,
  ...props
}: NativeViewProps & {
  /** A unique identifier within this accordion. */
  value: string
  /** Prevents this item's trigger from changing its panel. */
  disabled?: boolean
}) {
  const context = React.useContext(AccordionContext)
  if (!context) {
    throw new Error("AccordionItem must be inside Accordion.")
  }
  return (
    <Collapsible
      {...props}
      open={context.values.includes(value)}
      disabled={context.disabled || disabled}
      onOpenChange={(_open, details) => context.toggle(value, details)}
    />
  )
}

/** Announces expanded state and toggles its accordion item. @experimental */
const AccordionTrigger = CollapsibleTrigger

/** Removes a collapsed item's descendants from accessibility traversal. @experimental */
const AccordionPanel = CollapsiblePanel

export { Accordion, AccordionItem, AccordionTrigger, AccordionPanel }
