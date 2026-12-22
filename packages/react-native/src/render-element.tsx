import * as React from "react"
import { hosts, useHostProps } from "./hosts"

// Whether a handler marked its event handled.
function prevented(event: unknown) {
  const handled = event as
    | { isDefaultPrevented?: () => boolean; defaultPrevented?: boolean }
    | undefined
  return !!(handled?.isDefaultPrevented?.() ?? handled?.defaultPrevented)
}

/**
 * Later props win, except where they combine: style and ref, and event
 * handlers, where the later one runs first and can call `preventDefault()` to
 * skip the earlier. Undefined never replaces a value.
 * @experimental
 */
function mergeProps(...sources: Record<string, any>[]) {
  const result: Record<string, any> = {}
  for (const source of sources) {
    for (const key in source) {
      const value = source[key]
      if (value === undefined) {
        continue
      }
      const earlier = result[key]
      if (earlier === undefined) {
        result[key] = value
      } else if (key === "style" && earlier) {
        result.style = mergeStyles(earlier, value)
      } else if (key === "ref" && earlier) {
        result.ref = mergeRefs(earlier, value)
      } else if (
        /^on[A-Z]/.test(key) &&
        typeof earlier === "function" &&
        typeof value === "function"
      ) {
        result[key] = (...args: unknown[]) => {
          const returned = value(...args)
          if (!prevented(args[0])) {
            earlier(...args)
          }
          return returned
        }
      } else {
        result[key] = value
      }
    }
  }
  return result
}

function mergeStyles(earlier: unknown, later: unknown) {
  if (typeof earlier !== "function" && typeof later !== "function") {
    return [earlier, later]
  }
  const resolve = (style: unknown, state: unknown) =>
    typeof style === "function" ? style(state) : style
  return (state: unknown) => [resolve(earlier, state), resolve(later, state)]
}

const mergedRefs = new WeakMap<
  object,
  WeakMap<object, (el: unknown) => () => void>
>()

function setRef(ref: React.Ref<unknown>, el: unknown) {
  if (typeof ref === "function") {
    return ref(el) as unknown
  }
  if (ref) {
    ;(ref as React.RefObject<unknown>).current = el
  }
}

/** Stable for the same pair of refs, so React does not detach and reattach. */
function mergeRefs(a: React.Ref<any>, b: React.Ref<any>) {
  if (!a || !b) {
    return a ?? b
  }
  let inner = mergedRefs.get(a)
  if (!inner) {
    mergedRefs.set(a, (inner = new WeakMap()))
  }
  let merged = inner.get(b)
  if (!merged) {
    merged = (el: unknown) => {
      const cleanups = [setRef(a, el), setRef(b, el)]
      return () =>
        cleanups.forEach((cleanup, index) =>
          typeof cleanup === "function"
            ? cleanup()
            : setRef(index ? b : a, null)
        )
    }
    inner.set(b, merged)
  }
  return merged
}

/**
 * A part's `render` prop: an element that receives the part's props, or a
 * function of the props and the part's state that returns one.
 * @experimental
 */
type RenderProp<State = {}> =
  | React.ReactElement<any>
  | ((props: Record<string, any>, state: State) => React.ReactElement)

// React Native has no Server Components, so an element is never lazy.
const resolveLazy = <Render,>(render: Render) => render

// A component, since resolving the part's name to text takes hooks.
function Rendered({
  tag,
  own,
  render,
  state,
}: {
  tag: string
  own: Record<string, any>
  render: RenderProp<any>
  state: unknown
}) {
  const props = useHostProps(tag, own)
  return typeof render === "function"
    ? render(props, state)
    : React.cloneElement(
        render,
        mergeProps(props, render.props as Record<string, any>)
      )
}

/**
 * Renders the element of a part: the host for its tag, or what `render` gives.
 * @experimental
 */
function renderElement<State>(
  tag: string,
  props: Record<string, any>,
  render?: RenderProp<State>,
  state: State = {} as State
) {
  if (typeof props.style === "function") {
    props = { ...props, style: props.style(state) }
  }
  if (typeof props.children === "function") {
    props = { ...props, children: props.children(state) }
  }
  if (render) {
    // The app's own element follows state, since it may not take an animated style.
    const { live: _, ...own } = props
    return <Rendered tag={tag} own={own} render={render} state={state} />
  }
  return React.createElement(hosts[tag as keyof typeof hosts], props)
}

export {
  mergeProps,
  mergeRefs,
  mergeStyles,
  prevented,
  renderElement,
  resolveLazy,
  setRef,
  type RenderProp,
}
