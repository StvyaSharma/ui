import type { NativePressableProps as PressableProps } from "./native-props"
import { Pressable } from "react-native"

/** A native button that exposes pending state and blocks repeated presses. @experimental */
function Button({
  pending,
  disabled,
  accessibilityState,
  onPress,
  ...props
}: PressableProps & {
  /** Blocks activation and announces that work is in progress. */
  pending?: boolean
}) {
  return (
    <Pressable
      {...props}
      accessible
      accessibilityRole="button"
      accessibilityState={{
        ...accessibilityState,
        busy: !!pending,
        disabled: !!disabled || !!pending,
      }}
      disabled={disabled || pending}
      onPress={onPress}
    />
  )
}

export { Button }
