import { TokenInputExample } from "./TokenInputExample"
import * as React from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context"
import {
  Button,
  Checkbox,
  Switch,
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
  Tabs,
  TabsList,
  TabsTab,
  TabsPanel,
  Slider,
  Input,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
  useAccessibilityPreferences,
} from "@ui-sdk/react-native"

function App() {
  const [checked, setChecked] = React.useState(false)
  const [volume, setVolume] = React.useState(40)
  const preferences = useAccessibilityPreferences()
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.page}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.eyebrow}>UI SDK / REACT NATIVE</Text>
          <Text accessibilityRole="header" style={styles.title}>
            Native behavior.{"\n"}Your interface.
          </Text>
          <Text style={styles.description}>
            A working surface for native controls, selection, and accessible
            overlays.
          </Text>
          <TokenInputExample />
          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.heading}>
              Preferences
            </Text>
            <Checkbox
              accessibilityLabel="Enable reminders"
              checked={checked}
              onCheckedChange={(value) => setChecked(value === true)}
              style={styles.row}
            >
              <Text style={styles.label}>Reminders</Text>
              <Text style={styles.value}>{checked ? "On" : "Off"}</Text>
            </Checkbox>
            <View style={styles.row}>
              <Text style={styles.label}>Notifications</Text>
              <Switch accessibilityLabel="Notifications" />
            </View>
            <Input
              accessibilityLabel="Display name"
              placeholder="Your display name"
              style={styles.input}
            />
            <Text style={styles.label}>Volume: {volume}%</Text>
            <Slider
              accessibilityLabel="Volume"
              value={volume}
              onValueChange={setVolume}
              step={5}
              style={styles.slider}
            >
              {({ fraction }) => (
                <View style={styles.track}>
                  <View
                    style={[styles.fill, { width: `${fraction * 100}%` }]}
                  />
                </View>
              )}
            </Slider>
          </View>
          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.heading}>
              Selection
            </Text>
            <Tabs defaultValue="overview">
              <TabsList style={styles.tabs}>
                <TabsTab value="overview" style={styles.tab}>
                  <Text style={styles.label}>Overview</Text>
                </TabsTab>
                <TabsTab value="activity" style={styles.tab}>
                  <Text style={styles.label}>Activity</Text>
                </TabsTab>
              </TabsList>
              <TabsPanel value="overview">
                <Text style={styles.description}>
                  Select a tab to reveal its panel.
                </Text>
              </TabsPanel>
              <TabsPanel value="activity">
                <Text style={styles.description}>
                  You are viewing the activity panel.
                </Text>
              </TabsPanel>
            </Tabs>
            <Collapsible>
              <CollapsibleTrigger style={styles.row}>
                <Text style={styles.label}>Accessibility preferences</Text>
                <Text style={styles.value}>Details</Text>
              </CollapsibleTrigger>
              <CollapsiblePanel>
                <Text style={styles.description}>
                  Screen reader:{" "}
                  {preferences.screenReaderEnabled ? "on" : "off"}. Reduced
                  motion: {preferences.reduceMotionEnabled ? "on" : "off"}.
                </Text>
              </CollapsiblePanel>
            </Collapsible>
          </View>
          <Dialog>
            <DialogTrigger style={styles.primary}>
              <Text style={styles.primaryText}>Open native dialog</Text>
            </DialogTrigger>
            <DialogContent animationType="none">
              <SafeAreaView style={styles.page}>
                <View style={styles.content}>
                  <DialogTitle style={styles.title}>Native dialog</DialogTitle>
                  <DialogDescription style={styles.description}>
                    The platform modal isolates this content. Its heading
                    receives screen reader focus when it opens.
                  </DialogDescription>
                  <Input
                    accessibilityLabel="Dialog note"
                    placeholder="Add a note"
                    style={styles.input}
                  />
                  <DialogClose style={styles.primary}>
                    <Text style={styles.primaryText}>Close dialog</Text>
                  </DialogClose>
                </View>
              </SafeAreaView>
            </DialogContent>
          </Dialog>
          <Button
            disabled
            accessibilityLabel="Unavailable action"
            style={styles.row}
          >
            <Text style={styles.description}>Unavailable action</Text>
          </Button>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f7f5ef" },
  content: { padding: 24, gap: 24, paddingBottom: 48 },
  eyebrow: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#32624c",
  },
  title: {
    fontSize: 36,
    fontWeight: "600",
    letterSpacing: -1,
    color: "#15261e",
  },
  description: { fontSize: 17, lineHeight: 26, color: "#4d5c53" },
  section: {
    gap: 16,
    borderTopWidth: 1,
    borderColor: "#cbd3ca",
    paddingTop: 20,
  },
  heading: { fontSize: 21, fontWeight: "600", color: "#15261e" },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  label: { fontSize: 17, color: "#15261e", flexShrink: 1 },
  value: { fontSize: 16, color: "#32624c", fontWeight: "600" },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: "#657c6b",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    color: "#15261e",
  },
  slider: { minHeight: 48, justifyContent: "center" },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#cbd3ca",
    overflow: "hidden",
  },
  fill: { height: 8, backgroundColor: "#32624c" },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 16 },
  tab: {
    minHeight: 48,
    paddingHorizontal: 16,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#657c6b",
    borderRadius: 8,
  },
  primary: {
    minHeight: 52,
    backgroundColor: "#234d38",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  primaryText: { fontSize: 17, fontWeight: "600", color: "#ffffff" },
})

export default App
