import type { NativeViewProps as ViewProps } from "./native-props"
import type { NativePressableProps as PressableProps } from "./native-props"
import { pressHandler } from "./events"
import * as React from "react"
import { Pressable, View } from "react-native"
import type { InteractionDetails } from "@ui-sdk/core/native"
import { useInteraction } from "./primitive"

const CollapsibleContext = React.createContext<{
  open: boolean
  disabled: boolean
  toggle: (event: unknown) => void
} | null>(null)

function useCollapsible() {
  const context = React.useContext(CollapsibleContext)
  if (!context) {
    throw new Error("Collapsible parts must be inside Collapsible.")
  }
  return context
}

/** Owns the expanded state of a native disclosure. @experimental */
function Collapsible({
  open,
  defaultOpen,
  onOpenChange,
  disabled = false,
  ...props
}: ViewProps & {
  /** Controls whether the panel is expanded. */
  open?: boolean
  /** The initial uncontrolled expanded state. */
  defaultOpen?: boolean
  /** May cancel a request to expand or collapse. */
  onOpenChange?: (open: boolean, details: InteractionDetails) => void
  /** Prevents the trigger from changing the panel. */
  disabled?: boolean
}) {
  const interaction = useInteraction(
    {
      value: open,
      defaultValue: defaultOpen,
      onValueChange: onOpenChange,
      disabled,
    },
    false
  )
  return (
    <CollapsibleContext
      value={{
        open: interaction.value,
        disabled,
        toggle: (event) => {
          interaction.change(!interaction.value, { reason: "press", event })
        },
      }}
    >
      <View {...props} />
    </CollapsibleContext>
  )
}

/** A button announcing whether its panel is expanded. @experimental */
function CollapsibleTrigger({ onPress, disabled, ...props }: PressableProps) {
  const context = useCollapsible()
  return (
    <Pressable
      {...props}
      accessible
      accessibilityRole="button"
      accessibilityState={{
        expanded: context.open,
        disabled: context.disabled || !!disabled,
      }}
      disabled={context.disabled || disabled}
      onPress={pressHandler(onPress, context.toggle)}
    />
  )
}

/** Hidden panels are removed from both platforms' accessibility trees. @experimental */
function CollapsiblePanel({
  keepMounted,
  ...props
}: ViewProps & {
  /** Keeps a collapsed panel mounted while hiding its contents. */
  keepMounted?: boolean
}) {
  const context = useCollapsible()
  if (!context.open && !keepMounted) {
    return null
  }
  return (
    <View
      {...props}
      style={[props.style, !context.open ? { display: "none" } : undefined]}
      accessibilityElementsHidden={!context.open}
      importantForAccessibility={context.open ? "auto" : "no-hide-descendants"}
    />
  )
}

export { Collapsible, CollapsibleTrigger, CollapsiblePanel }
