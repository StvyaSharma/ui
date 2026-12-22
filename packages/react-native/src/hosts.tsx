import * as React from "react"
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextProps,
} from "react-native"
import type { LivePart } from "./gestures-context"
import { useNames, useTextFor } from "./names"

type HostProps = Record<string, any>

/** The element a part draws with, and its style, on the UI thread if its `live` says so. */
function liveHost(
  tag: string,
  own: React.ElementType,
  { live, ...props }: HostProps
) {
  const part = live as LivePart | undefined
  return {
    Host: part?.hosts[tag] ?? own,
    props: part ? { ...props, style: [props.style, part.style] } : props,
  }
}

// Roles that say something on their own. A plain View is skipped without `accessible`.
const spoken = new Set(["alert", "img", "meter", "progressbar", "slider"])

const isText = (node: React.ReactNode) =>
  typeof node === "string" || typeof node === "number"

// React Native throws on words outside a Text, so a part's own words get one.
function withText(children: React.ReactNode) {
  if (isText(children)) {
    return <Text>{children}</Text>
  }
  if (!Array.isArray(children) || !children.some(isText)) {
    return children
  }
  const nodes: React.ReactNode[] = []
  let words = ""
  for (const child of [...React.Children.toArray(children), null]) {
    if (isText(child)) {
      words += child
      continue
    }
    if (words) {
      nodes.push(<Text key={`text-${nodes.length}`}>{words}</Text>)
      words = ""
    }
    nodes.push(child)
  }
  return nodes
}

// A label's own `aria-label` says it when its words are in a component.
const wordsOf = (props: HostProps) => props["aria-label"] ?? props.children

const named = new Set(["button", "text"])

/** What a host adds to a part's props, for an element of the app's own. */
function useHostProps(tag: string, props: HostProps) {
  const words = named.has(tag) ? wordsOf(props) : undefined
  useTextFor(words === undefined ? undefined : props.id, words)
  const own = useNames(props)
  return tag === "button"
    ? {
        accessible: true,
        role: "button",
        ...own,
        disabled: own.disabled || own["aria-disabled"],
      }
    : own
}

function HostView(own: HostProps) {
  const { Host, props } = liveHost("view", View, own)
  return (
    <Host accessible={spoken.has(props.role) || undefined} {...useNames(props)}>
      {withText(props.children)}
    </Host>
  )
}

function HostText({
  ref,
  ...props
}: HostProps & { ref?: React.ComponentProps<typeof Text>["ref"] }) {
  useTextFor(props.id, wordsOf(props))
  const named = useNames(props) as TextProps
  // iOS calls text that takes a press a link, which a label isn't.
  const role = named.onPress && !named.role ? "text" : undefined
  return <Text accessibilityRole={role} {...named} ref={ref} />
}

function HostButton(props: HostProps) {
  const { disabled, ...named } = useNames(props)
  useTextFor(props.id, wordsOf(props))
  return (
    <Pressable
      accessible
      role="button"
      {...named}
      disabled={disabled || named["aria-disabled"]}
    >
      {withText(props.children)}
    </Pressable>
  )
}

function HostImage(own: HostProps) {
  const { Host, props } = liveHost("image", Image, own)
  return <Host {...useNames(props)} />
}

// Android's text input takes no children beside its value, not even empty ones.
function HostInput({ children: _, ...props }: HostProps) {
  const named = useNames(props)
  return (
    <TextInput
      {...named}
      editable={named.editable ?? !named["aria-disabled"]}
    />
  )
}

function HostScroll(props: HostProps) {
  return <ScrollView {...useNames(props)} />
}

const hosts = {
  button: HostButton,
  image: HostImage,
  input: HostInput,
  scroll: HostScroll,
  text: HostText,
  view: HostView,
}

export { hosts, useHostProps }
