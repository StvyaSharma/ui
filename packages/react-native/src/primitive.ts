import * as React from "react"
import { createInteraction, type InteractionOptions } from "@ui-sdk/core/native"
import { AccessibilityInfo, type View, type Text } from "react-native"

/** Subscribes native parts to a DOM-free core interaction. @experimental */
function useInteraction<Value>(
  options: InteractionOptions<Value>,
  fallback: Value
) {
  const [interaction] = React.useState(() =>
    createInteraction(options, fallback)
  )
  const [, refresh] = React.useReducer((version: number) => version + 1, 0)
  React.useLayoutEffect(() => interaction.subscribe(refresh), [interaction])
  React.useLayoutEffect(() => {
    interaction.update(options)
  })
  const value =
    options.value === undefined ? interaction.getValue() : options.value
  return { value, change: interaction.change }
}

/** Moves VoiceOver or TalkBack focus to an accessible native view. @experimental */
function focusNative(ref: React.RefObject<View | Text | null>) {
  if (ref.current) {
    AccessibilityInfo.sendAccessibilityEvent(ref.current, "focus")
  }
}

export { useInteraction, focusNative }
export type {
  InteractionDetails,
  InteractionOptions,
} from "@ui-sdk/core/native"
