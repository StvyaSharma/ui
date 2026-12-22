import * as React from "react"
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native"
import { GestureHandlerRootView } from "react-native-gesture-handler"
import { DrawerSheet } from "./gesture-drawer"
import { ToastSwipe } from "./gesture-toast"
import { useLive, useLivePart, useTouches } from "./gesture-touches"
import { GesturesContext, type Gestures } from "./gestures-context"

/**
 * The props of `GestureRoot`.
 * @experimental
 */
type GestureRootProps = {
  children?: React.ReactNode
  /** Styles the view it renders, which fills its parent. */
  style?: StyleProp<ViewStyle>
}

/**
 * Makes every drag inside it follow the finger on the UI thread, so it stays smooth while JavaScript is busy.
 * Put it around the app, outside `OverlayRoot`. It needs `react-native-gesture-handler`,
 * `react-native-reanimated` and `react-native-worklets`, which the rest of the package does without.
 *
 * ```tsx
 * <GestureRoot>
 *   <OverlayRoot>
 *     <App />
 *   </OverlayRoot>
 * </GestureRoot>
 * ```
 * @experimental
 */
function GestureRoot({ children, style }: GestureRootProps) {
  return (
    <GestureHandlerRootView style={[styles.root, style]}>
      <GesturesContext.Provider value={gestures}>
        {children}
      </GesturesContext.Provider>
    </GestureHandlerRootView>
  )
}

// A Modal is a window of its own, which Android hears gestures in only through its own root.
const Root: Gestures["Root"] = ({ children }) => (
  <GestureHandlerRootView style={styles.root}>
    {children}
  </GestureHandlerRootView>
)

const gestures: Gestures = {
  isOn: true,
  Root,
  Sheet: DrawerSheet,
  Swipe: ToastSwipe,
  useLive,
  useLivePart,
  useTouches,
}

const styles = StyleSheet.create({ root: { flex: 1 } })

export { GestureRoot, type GestureRootProps }
