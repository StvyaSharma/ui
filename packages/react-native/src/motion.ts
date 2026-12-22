import * as React from "react"
import { AccessibilityInfo } from "react-native"

/** Whether the user asked for less motion, which is read as the part mounts and when it changes. */
function useReducedMotion() {
  const [isReduced, setReduced] = React.useState(false)
  React.useEffect(() => {
    let mounted = true
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) {
        setReduced(value)
      }
    })
    const listener = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced
    )
    return () => {
      mounted = false
      listener.remove()
    }
  }, [])
  return isReduced
}

export { useReducedMotion }
