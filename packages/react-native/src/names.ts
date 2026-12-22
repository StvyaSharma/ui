// Resolves `aria-labelledby` and `aria-describedby`, which React Native
// supports on Android only or not at all, to the text of the parts they name.
import * as React from "react"

const textById = new Map<string, string>()
const wordless = new Set<string>()
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// What `notLabel` marks a part with, like an item's check.
const notLabelKey = Symbol.for("ui-sdk.not-label")

// check-code: allow return-type recursive, so TypeScript cannot infer it.
function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(textOf).join("")
  }
  return React.isValidElement<{ children?: React.ReactNode }>(node) &&
    !(node.type as { [notLabelKey]?: boolean })[notLabelKey]
    ? textOf(node.props.children)
    : ""
}

/** Makes a text part's words the name of the parts that point at its id. */
function useTextFor(id: string | undefined, children: React.ReactNode) {
  const text = textOf(children)
  const isWordless = !text && React.isValidElement(children)
  React.useLayoutEffect(() => {
    if (id && isWordless) {
      wordless.add(id)
      return () => void wordless.delete(id)
    }
    if (!id || !text) {
      return
    }
    textById.set(id, text)
    listeners.forEach((listener) => listener())
    return () => {
      textById.delete(id)
      listeners.forEach((listener) => listener())
    }
  }, [id, text, isWordless])
}

const textsOf = (ids: string | undefined) =>
  ids
    ?.split(" ")
    .map((id) => textById.get(id))
    .filter(Boolean)
    .join(", ")

const warned = new Set<string>()

// A label that shows its words through a component of its own, like a translation.
function warnUnnamed(ids: string) {
  if (textsOf(ids) || !ids.split(" ").some((id) => wordless.has(id))) {
    return
  }
  if (!warned.has(ids)) {
    warned.add(ids)
    console.warn(
      `[ui-sdk] The label "${ids}" shows its text through a component, so iOS can't read it. Give the label an \`aria-label\` with the same words.`
    )
  }
}

/** The props with the part's name and hint filled in. The author's own win. */
function useNames(props: Record<string, any>) {
  const { "aria-describedby": describedBy, ...rest } = props
  const labelledBy = props["aria-labelledby"] as string | undefined
  const isNamed = props["aria-label"] !== undefined
  const label = React.useSyncExternalStore(subscribe, () => textsOf(labelledBy))
  const hint = React.useSyncExternalStore(subscribe, () => textsOf(describedBy))
  // Android can still follow the id to a label whose words can't be read here.
  if (label || isNamed) {
    delete rest["aria-labelledby"]
  }
  if (label && !isNamed) {
    rest["aria-label"] = label
  }
  React.useEffect(() => {
    if (__DEV__ && labelledBy && !isNamed) {
      warnUnnamed(labelledBy)
    }
  }, [labelledBy, isNamed])
  if (hint && rest.accessibilityHint === undefined) {
    rest.accessibilityHint = hint
  }
  return rest
}

export { textOf, useNames, useTextFor }
