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
import { useNames, useTextFor } from "./names"

type HostProps = Record<string, any>

// Roles that say something on their own. A plain View is skipped without `accessible`.
const spoken = new Set(["alert", "img", "meter", "progressbar", "slider"])

function HostView(props: HostProps) {
  return (
    <View
      accessible={spoken.has(props.role) || undefined}
      {...useNames(props)}
    />
  )
}

function HostText({ ref, ...props }: HostProps & { ref?: React.Ref<any> }) {
  useTextFor(props.id, props.children)
  return <Text {...(useNames(props) as TextProps)} ref={ref} />
}

function HostButton(props: HostProps) {
  const { disabled, ...named } = useNames(props)
  return (
    <Pressable
      accessible
      role="button"
      {...named}
      disabled={disabled || named["aria-disabled"]}
    />
  )
}

function HostImage(props: HostProps) {
  return <Image {...(useNames(props) as { source: number })} />
}

function HostInput(props: HostProps) {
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

export { hosts }
