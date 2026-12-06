import * as React from "react"
import { AccessibilityInfo } from "react-native"

/** Subscribes to screen reader and reduced motion changes, cleaning up on unmount. @experimental */
function useAccessibilityPreferences() {
  const [preferences, setPreferences] = React.useState({
    screenReaderEnabled: false,
    reduceMotionEnabled: true,
  })
  React.useEffect(() => {
    let mounted = true
    let screenReaderChanged = false
    let reduceMotionChanged = false
    const screenReader = AccessibilityInfo.addEventListener(
      "screenReaderChanged",
      (enabled) => {
        screenReaderChanged = true
        setPreferences((current) => ({
          ...current,
          screenReaderEnabled: enabled,
        }))
      }
    )
    const reduceMotion = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (enabled) => {
        reduceMotionChanged = true
        setPreferences((current) => ({
          ...current,
          reduceMotionEnabled: enabled,
        }))
      }
    )
    AccessibilityInfo.isScreenReaderEnabled().then(
      (enabled) => {
        if (mounted && !screenReaderChanged) {
          setPreferences((current) => ({
            ...current,
            screenReaderEnabled: enabled,
          }))
        }
      },
      () => {}
    )
    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => {
        if (mounted && !reduceMotionChanged) {
          setPreferences((current) => ({
            ...current,
            reduceMotionEnabled: enabled,
          }))
        }
      },
      () => {}
    )
    return () => {
      mounted = false
      screenReader.remove()
      reduceMotion.remove()
    }
  }, [])
  return preferences
}

/** Announces completed actions without creating a hidden view. @experimental */
function announceNative(message: string) {
  AccessibilityInfo.announceForAccessibility(message)
}

export { useAccessibilityPreferences, announceNative }
