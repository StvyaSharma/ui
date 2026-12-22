import { StyleSheet, Text } from "react-native"
import {
  Listbox,
  ListboxItem,
  ListboxItemIndicator,
} from "@ui-sdk/react-native/listbox"
import { Tree } from "@ui-sdk/react-native/tree"
import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallIndicator,
  WaterfallRow,
  WaterfallRowHeader,
} from "@ui-sdk/react-native/waterfall"
import { logger } from "./log"
import { theme } from "./theme"

const files = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "app", label: "app.tsx" },
      { value: "log", label: "log.ts" },
    ],
  },
  { value: "readme", label: "README.md" },
]

const spans = [
  {
    value: "page",
    label: "Page",
    start: 0,
    duration: 100,
    children: [{ value: "api", label: "API", start: 20, duration: 50 }],
  },
]

function Lists() {
  return (
    <>
      <Listbox
        aria-label="Colors"
        multiple
        onValueChange={logger("colors")}
        style={theme.panel}
      >
        {["Red", "Green", "Blue"].map((value) => (
          <ListboxItem
            key={value}
            value={value}
            style={(state) => [
              theme.item,
              theme.row,
              state.selected && theme.selected,
            ]}
          >
            <Text>{value}</Text>
            <ListboxItemIndicator>
              <Text>✓</Text>
            </ListboxItemIndicator>
          </ListboxItem>
        ))}
      </Listbox>

      <Tree
        aria-label="Files"
        items={files}
        checkable
        onValueChange={logger("file")}
        onCheckedChange={logger("checked")}
      />

      <Waterfall
        aria-label="Requests"
        items={spans}
        onValueChange={logger("span")}
      >
        <WaterfallAxis style={styles.axis} />
        {["page", "api"].map((value) => (
          <WaterfallRow key={value} value={value} style={theme.item}>
            <WaterfallRowHeader>
              {value === "page" && (
                <WaterfallIndicator testID="span-toggle" hitSlop={8}>
                  <Text>▸</Text>
                </WaterfallIndicator>
              )}
              <Text>{value}</Text>
            </WaterfallRowHeader>
            <WaterfallBar barStyle={styles.bar} style={styles.track} />
          </WaterfallRow>
        ))}
      </Waterfall>
    </>
  )
}

const styles = StyleSheet.create({
  axis: { height: 20 },
  bar: { backgroundColor: "#2563eb", borderRadius: 4 },
  track: { height: 16 },
})

export { Lists }
