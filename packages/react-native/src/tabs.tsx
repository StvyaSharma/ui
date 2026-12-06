import type { NativeViewProps as ViewProps } from "./native-props"
import { View } from "react-native"
import { SelectionRoot, SelectionItem, useSelection } from "./selection-parts"

/** Owns a selected tab; provide defaultValue to select an initial panel. @experimental */
const Tabs = SelectionRoot

/** Groups tabs without combining their accessibility elements. @experimental */
function TabsList(props: ViewProps) {
  return <View {...props} accessibilityRole="tablist" accessible={false} />
}

/** A tab announced with its selected and disabled states. @experimental */
function TabsTab(props: Omit<Parameters<typeof SelectionItem>[0], "role">) {
  return <SelectionItem {...props} role="tab" />
}

/** Renders the selected panel and hides inactive mounted descendants. @experimental */
function TabsPanel({
  value,
  keepMounted,
  ...props
}: ViewProps & {
  /** The tab that reveals this panel. */
  value: string
  /** Keeps inactive panel state while removing it from accessibility traversal. */
  keepMounted?: boolean
}) {
  const context = useSelection()
  const selected = context.value === value
  if (!selected && !keepMounted) {
    return null
  }
  return (
    <View
      {...props}
      style={[props.style, !selected ? { display: "none" } : undefined]}
      accessibilityElementsHidden={!selected}
      importantForAccessibility={selected ? "auto" : "no-hide-descendants"}
    />
  )
}

export { Tabs, TabsList, TabsTab, TabsPanel }
