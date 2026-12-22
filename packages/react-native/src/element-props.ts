// React Native's half of `use-primitive.tsx`, which is copied from `@ui-sdk/react`.
import type { Attrs, Part } from "@ui-sdk/core"
import { handlers as partHandlers, yieldToAuthor } from "@ui-sdk/core/renderer"
import { provideNative, setAnnouncer } from "@ui-sdk/core/renderer/native"
import type * as React from "react"
import {
  AccessibilityInfo,
  I18nManager,
  Platform,
  type GestureResponderEvent,
  type HostInstance,
  type ImageProps,
  type PressableProps,
  type ScrollViewProps,
  type TextInputProps,
  type TextProps,
  type ViewProps,
  type ViewStyle,
} from "react-native"
import { pressEvent } from "./press-event"
import {
  mergeRefs,
  mergeStyles,
  prevented,
  type RenderProp,
} from "./render-element"

provideNative({ os: Platform.OS, isRTL: () => I18nManager.isRTL })
setAnnouncer((text, priority) =>
  AccessibilityInfo.announceForAccessibilityWithOptions(text, {
    queue: priority === "polite",
  })
)

// An interface, so declaration files name it.
interface HostElement extends HostInstance {}

const elements = new WeakMap<Part, HostElement>()

// `bind` is the DOM's work, like arrow keys and hover, so a part only keeps its element.
const attach = (part: Part) => (el: HostElement | null) => {
  if (el) {
    elements.set(part, el)
  } else {
    elements.delete(part)
  }
}
const elementOf = (part: Part) => elements.get(part)

// Core writes these to a DOM element itself. Here every attribute goes through a render.
const directNames = (_part: Part) => undefined

const flags = new Set([
  "aria-busy",
  "aria-disabled",
  "aria-expanded",
  "aria-hidden",
  "aria-modal",
  "aria-selected",
])
const numbers = new Set(["aria-valuemax", "aria-valuemin", "aria-valuenow"])
const texts = new Set([
  "alt",
  "aria-describedby",
  "aria-label",
  "aria-labelledby",
  "aria-live",
  "aria-valuetext",
  "id",
])

const styleNames: Record<string, string[]> = {
  bottom: ["bottom"],
  height: ["height"],
  "inset-block": ["top", "bottom"],
  "inset-inline-end": ["end"],
  "inset-inline-start": ["start"],
  left: ["left"],
  position: ["position"],
  right: ["right"],
  top: ["top"],
  width: ["width"],
}

// The sizes and positions a slot sets, like a progress bar's width. A CSS variable has no meaning here.
function nativeStyle(css: string) {
  const style: Record<string, string | number> = {}
  for (const declaration of css.split(";")) {
    const [name, value = ""] = declaration.split(":").map((text) => text.trim())
    const isLength = /^-?[\d.]+(px)?$/.test(value)
    if (!isLength && !/^-?[\d.]+%$|^absolute$|^relative$/.test(value)) {
      continue
    }
    for (const property of styleNames[name] ?? []) {
      style[property] = isLength ? parseFloat(value) : value
    }
  }
  return style as ViewStyle
}

// React Native reads no state out for these roles, and does for the plain ones.
const spokenRoles: Record<string, string> = {
  menuitemcheckbox: "checkbox",
  menuitemradio: "radio",
}

/** A slot's HTML attributes as React Native props. Those with no native meaning are left out. */
function nativeProps(slotAttrs: Attrs, pressable = false) {
  const props: Record<string, any> = {}
  for (const name in slotAttrs) {
    const value = slotAttrs[name]
    if (value === undefined) {
      continue
    }
    if (name === "role") {
      const cell = pressable ? "button" : "cell"
      props.role = value === "gridcell" ? cell : (spokenRoles[value] ?? value)
    } else if (flags.has(name)) {
      props[name] = value === "true"
    } else if (numbers.has(name)) {
      props[name] = Number(value)
    } else if (texts.has(name)) {
      props[name] = value
    } else if (name === "aria-checked") {
      props[name] = value === "mixed" ? "mixed" : value === "true"
    } else if (name === "aria-pressed" || name === "aria-current") {
      props["aria-selected"] ??= value !== "false"
    } else if (name === "style") {
      props.style = { ...nativeStyle(value), ...props.style }
    } else if (name === "disabled") {
      props["aria-disabled"] = true
    } else if (name === "hidden") {
      props.style = { ...props.style, display: "none" }
    } else if (name === "inert") {
      props["aria-hidden"] = true
      props.pointerEvents = "none"
    }
  }
  return props
}

const pressHandlers = new WeakMap<
  object,
  (event: GestureResponderEvent) => void
>()

function pressHandlerOf(part: Part) {
  const events = partHandlers(part)
  const { click } = events
  if (!click) {
    return undefined
  }
  let press = pressHandlers.get(events)
  if (!press) {
    press = (event) => click(pressEvent(event))
    pressHandlers.set(events, press)
  }
  return press
}

function elementPropsFromAttrs(
  part: Part,
  slotAttrs: Attrs,
  user: Record<string, any>,
  userId: string | undefined,
  slotRef: (el: HostElement | null) => void,
  skipRender = false
) {
  const result: Record<string, any> = {}
  const press = pressHandlerOf(part)
  if (user.accessibilityLabel != null && user["aria-label"] == null) {
    user = { ...user, "aria-label": user.accessibilityLabel }
  }
  for (const key in user) {
    if (user[key] !== undefined && !(skipRender && key === "render")) {
      result[key] = user[key]
    }
  }
  if (press) {
    const own = result.onPress as typeof press | undefined
    result.onPress = own
      ? (event: GestureResponderEvent) => {
          own(event)
          if (!prevented(event)) {
            press(event)
          }
        }
      : press
  }
  const own = nativeProps(
    yieldToAuthor(
      slotAttrs,
      (name) => user[name] != null,
      (name) => user[name]
    ),
    press !== undefined
  )
  for (const name in own) {
    result[name] =
      name === "style" && result.style
        ? mergeStyles(result.style, own.style)
        : own[name]
  }
  if (userId !== undefined) {
    result.id = userId
  }
  result.ref = result.ref ? mergeRefs(result.ref, slotRef) : slotRef
  return result
}

type TagProps = {
  button: PressableProps
  image: ImageProps
  input: TextInputProps
  scroll: ScrollViewProps
  text: TextProps
  view: ViewProps
}

type Tag = keyof TagProps
type DefaultTag = "view"
const defaultTag: DefaultTag = "view"

type StyleOf<T extends Tag> = T extends "button"
  ? ViewProps["style"]
  : TagProps[T]["style"]

/**
 * Props every part takes: its element's props, `render`, and styles and
 * children that may be functions of the part's state.
 * @experimental
 */
type PartProps<T extends Tag, State = {}> = Omit<
  TagProps[T],
  "style" | "children"
> & {
  /** Gets the native element. */
  ref?: React.Ref<HostElement>
  /** Styles, or a function of the part's state that returns them. */
  style?: StyleOf<T> | ((state: State) => StyleOf<T>)
  /** Renders your own element: one that receives the part's props, or a function of the props and the state. */
  render?: RenderProp<State>
  /** Content, or a function of the part's state that returns it. */
  children?: React.ReactNode | ((state: State) => React.ReactNode)
}

export {
  attach,
  type DefaultTag,
  defaultTag,
  directNames,
  elementOf,
  elementPropsFromAttrs,
  type HostElement,
  type PartProps,
  type Tag,
}
