// What the list components share: Listbox, Select, Combobox, Autocomplete and Command.
import type { MatchSegment } from "@ui-sdk/core/combobox"
import * as React from "react"
import { StyleSheet, Text, type HostInstance } from "react-native"
import { textOf } from "./names"
import { mergeRefs } from "./render-element"

type ItemMeta = {
  value: unknown
  label?: string
  keywords?: string[]
  disabled?: boolean
  group?: string
  pinned?: boolean
}

type ListApi = {
  internal: {
    keyOf?: (value: unknown) => string
    listbox: {
      register: (key: string, el: any, meta: () => ItemMeta) => () => void
    }
  }
}

const following = 4
let made = 0

// Core orders a list's items by where their elements are, and reads nothing
// else of them here. It never finds a parent to scroll, which is the DOM's.
function orderedItem(el: HostInstance) {
  const order = ++made
  return {
    el,
    order,
    isConnected: true,
    ownerDocument: { activeElement: null },
    parentElement: null,
    parentNode: null,
    compareDocumentPosition: (other: { el: any; order: number }) =>
      "compareDocumentPosition" in el
        ? (el as any).compareDocumentPosition(other.el)
        : other.order > order
          ? following
          : 0,
    focus() {},
    getAttribute: () => null,
    matches: () => false,
  }
}

/** An item's `ref`, which tells the list the item is there, with its label and value. */
function useListItem(
  { api }: { api: ListApi },
  { value, label, ...meta }: ItemMeta,
  {
    children,
    ref,
  }: { children?: unknown; ref?: React.Ref<HostInstance> | undefined }
) {
  const { keyOf = String, listbox } = api.internal
  const key = keyOf(value)
  const latest = React.useRef<ItemMeta>({ value })
  React.useLayoutEffect(() => {
    const words =
      typeof children === "function" ? "" : textOf(children as React.ReactNode)
    latest.current = { ...meta, value, label: label ?? (words || key) }
  })
  const register = React.useCallback(
    (el: HostInstance | null) =>
      el
        ? listbox.register(key, orderedItem(el), () => latest.current)
        : undefined,
    [listbox, key]
  )
  return ref ? mergeRefs(ref, register) : register
}

/** The text of an item, with the parts the search matched in bold. */
function MatchedText({ segments }: { segments: MatchSegment[] }) {
  return segments.map(({ text, match }, index) =>
    match ? (
      <Text key={index} style={styles.match}>
        {text}
      </Text>
    ) : (
      text
    )
  )
}

const styles = StyleSheet.create({ match: { fontWeight: "bold" } })

export { MatchedText, useListItem }
