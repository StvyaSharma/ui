// The DOM's half of `use-primitive.tsx`, which `@ui-sdk/react-native` shares with its own.
import type { Attrs, Part } from "@ui-sdk/core"
import {
  handlers as partHandlers,
  ref,
  yieldToAuthor,
} from "@ui-sdk/core/renderer"
import * as React from "react"
import {
  mergeClassNames,
  mergeRefs,
  mergeStyles,
  prevented,
  type RenderProp,
} from "./render-element"

// Names React spells in camel case, by their lowercase DOM name, like
// `tabindex: "tabIndex"`, with `prefix` before each.
const camelCase = (names: string, prefix = "") =>
  Object.fromEntries(
    names.split(" ").map((name) => [name.toLowerCase(), prefix + name])
  )

// The attribute translations React needs: names it spells in camel case, and
// the `checked` attribute, which is the default checkedness in HTML and which
// React calls defaultChecked.
const propNames: Record<string, string> = {
  class: "className",
  for: "htmlFor",
  checked: "defaultChecked",
  .../* @__PURE__ */ camelCase(
    "tabIndex readOnly inputMode enterKeyHint autoComplete autoCapitalize autoCorrect spellCheck contentEditable maxLength minLength"
  ),
}
const booleans = new Set([
  "hidden",
  "disabled",
  "readonly",
  "required",
  "inert",
  "checked",
  "multiple",
])

// "position:absolute;margin:-1px" becomes { position: "absolute", margin: "-1px" }.
// Parts render the same few styles again and again, so each text is parsed
// once. React only reads the objects. The cache empties when it fills, since
// a drag writes a new position on every move.
const styles = new Map<string, Record<string, string>>()

function styleObject(css: string) {
  let style = styles.get(css)
  if (style) {
    return style
  }
  style = {}
  for (const declaration of css.split(";")) {
    const index = declaration.indexOf(":")
    if (index === -1) {
      continue
    }
    const name = declaration.slice(0, index).trim()
    style[
      name.startsWith("--")
        ? name
        : name.replace(/-(\w)/g, (_, char: string) => char.toUpperCase())
    ] = declaration.slice(index + 1).trim()
  }
  if (styles.size >= 500) {
    styles.clear()
  }
  styles.set(css, style)
  return style
}

// DOM event names to React prop names. React's onChange fires on every
// input, like the DOM's input event.
const eventProps: Record<string, string> = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ camelCase(
    "Click KeyDown KeyUp ContextMenu PointerDown MouseDown PointerUp PointerMove",
    "on"
  ),
  {
    dblclick: "onDoubleClick",
    focusin: "onFocus",
    focusout: "onBlur",
    input: "onChange",
    submit: "onSubmit",
  }
)

// Every other type is the element's own listener, which core attaches, so a
// slot's `on.focus` or `on.wheel` works like `on.keydown`. That includes
// pointerenter and pointerleave. React fires onPointerEnter and onPointerLeave
// while it handles the pointerout or pointerover before them, and passes that
// event as nativeEvent, so moving straight from one trigger to the next, its
// target is the trigger the pointer left. Core hears the real events, as in
// Vue and web components. A user's React handler can't skip these with
// preventDefault(), since core doesn't wait for it.
const host = {
  by: "framework",
  attaches: /* @__PURE__ */ Object.keys(eventProps),
} as const

type HostElement = HTMLElement

const attach = (part: Part) => ref(part, host)
const elementOf = (part: Part) => part.el

type CachedReactHandlers = {
  source: ReturnType<typeof partHandlers>
  handlers: Record<string, (event: React.SyntheticEvent) => void> | null
}

const cachedReactHandlers = new WeakMap<Part, CachedReactHandlers>()

function reactHandlersOf(part: Part) {
  const partEvents = partHandlers(part)
  const cached = cachedReactHandlers.get(part)
  if (cached && cached.source === partEvents) {
    return cached.handlers
  }
  let handlers: Record<string, (event: React.SyntheticEvent) => void> | null =
    null
  for (const type in partEvents) {
    const prop = eventProps[type]
    if (!prop) {
      continue
    }
    const handler = partEvents[type as keyof typeof partEvents]!
    ;(handlers ??= {})[prop] = (event) => {
      handler(event.nativeEvent)
      // A handler that ran after ours, like a router link's own onClick, reads React's event.
      if (event.nativeEvent.defaultPrevented && !event.isDefaultPrevented()) {
        event.preventDefault()
      }
    }
  }
  cachedReactHandlers.set(part, { source: partEvents, handlers })
  return handlers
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
  const handlers = reactHandlersOf(part)
  if (handlers) {
    for (const key in handlers) {
      result[key] = handlers[key]
    }
  }
  for (const key in user) {
    if (skipRender && key === "render") {
      continue
    }
    const value = user[key]
    if (value === undefined) {
      continue
    }
    const earlier = result[key]
    if (
      earlier !== undefined &&
      typeof earlier === "function" &&
      typeof value === "function"
    ) {
      result[key] = (...args: unknown[]) => {
        value(...args)
        if (!prevented(args[0])) {
          earlier(...args)
        }
      }
    } else {
      result[key] = value
    }
  }
  const own = yieldToAuthor(
    slotAttrs,
    (name) => user[propNames[name] ?? name] != null,
    (name) => user[propNames[name] ?? name]
  )
  for (const name in own) {
    const raw = own[name]
    if (raw === undefined) {
      continue
    }
    const prop = propNames[name] ?? name
    const value = booleans.has(name)
      ? true
      : name === "style"
        ? styleObject(raw)
        : raw
    const earlier = result[prop]
    if (earlier === undefined) {
      result[prop] = value
    } else if (prop === "className" && earlier) {
      result.className = mergeClassNames(earlier, value)
    } else if (prop === "style" && earlier) {
      result.style = mergeStyles(earlier, value)
    } else {
      result[prop] = value
    }
  }
  if (userId !== undefined) {
    result.id = userId
  }
  result.ref = result.ref ? mergeRefs(result.ref, slotRef) : slotRef
  return result
}

type Tag = keyof React.JSX.IntrinsicElements

/**
 * Props every part takes: its element's props, `render`, and class names and
 * styles that may be functions of the part's state.
 * @stable
 */
type PartProps<T extends Tag, State = {}> = Omit<
  React.ComponentProps<T>,
  "className" | "style" | "children"
> & {
  /** Class names, or a function of the part's state that returns them. */
  className?: string | ((state: State) => string | undefined)
  /** Styles, or a function of the part's state that returns them. */
  style?:
    React.CSSProperties | ((state: State) => React.CSSProperties | undefined)
  /** Renders your own element: one that receives the part's props, or a function of the props and the state. */
  render?: RenderProp<State>
  /** Content, or a function of the part's state that returns it. */
  children?: React.ReactNode | ((state: State) => React.ReactNode)
}

export {
  attach,
  elementOf,
  elementPropsFromAttrs,
  type HostElement,
  type PartProps,
  type Tag,
}
