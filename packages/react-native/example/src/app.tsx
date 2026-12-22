import * as React from "react"
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { GestureRoot } from "@ui-sdk/react-native/gestures"
import { OverlayRoot } from "@ui-sdk/react-native/overlay"
import { ToastRegion } from "@ui-sdk/react-native/toast"
import { Controls } from "./controls"
import { Dates } from "./dates"
import { Drags } from "./drags"
import { Lists } from "./lists"
import { useLog } from "./log"
import { Media } from "./media"
import { Popups } from "./popups"
import { Search } from "./search"
import { theme } from "./theme"

const screens = { Controls, Popups, Search, Lists, Dates, Drags, Media }
type Name = keyof typeof screens

function App() {
  return (
    <GestureRoot>
      <OverlayRoot>
        <Screens />
      </OverlayRoot>
    </GestureRoot>
  )
}

function Screens() {
  const [name, setName] = React.useState<Name>("Controls")
  const Screen = screens[name]
  return (
    <View style={styles.app}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.nav}>
        {(Object.keys(screens) as Name[]).map((key) => (
          <Pressable
            key={key}
            role="button"
            testID={`nav-${key}`}
            onPress={() => setName(key)}
            style={[styles.link, key === name && theme.selected]}
          >
            <Text>{key}</Text>
          </Pressable>
        ))}
      </View>
      <LastChange />
      <ScrollView
        contentContainerStyle={styles.screen}
        keyboardShouldPersistTaps="handled"
      >
        <Screen />
      </ScrollView>
      <ToastRegion style={styles.toasts} />
    </View>
  )
}

function LastChange() {
  return (
    <Text testID="log" numberOfLines={1} style={styles.log}>
      {useLog() || "Changes show here"}
    </Text>
  )
}

const styles = StyleSheet.create({
  app: { backgroundColor: "#fff", flex: 1, paddingTop: 60 },
  link: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8 },
  log: { color: "#71717a", paddingHorizontal: 16, paddingVertical: 6 },
  nav: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 8 },
  screen: { gap: 20, padding: 16, paddingBottom: 80 },
  toasts: { bottom: 32, end: 16, start: 16 },
})

export { App }
