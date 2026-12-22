// What Date Input and Time Input render alike: the root with its segments, and
// a segment, which is a text field or the text between fields.
import type {
  dateInput,
  DateInputSegmentData,
  DateInputSegmentState,
  DateInputState,
} from "@ui-sdk/core/date-input"
import * as React from "react"
import { StyleSheet, type HostInstance } from "react-native"
import { createContext } from "./contexts"
import { controlRender, type useFieldControl } from "./field-context"
import { keyEvent } from "./press-event"
import { mergeRefs } from "./render-element"
import { inputEvent, type Native, useFieldFocus } from "./text-control"
import {
  useHandle,
  usePart,
  type PartProps,
  type usePrimitive,
} from "./use-primitive"

type RootProps = PartProps<"view", DateInputState>

type SegmentProps = Omit<Native<DateInputSegmentState>, "children"> & {
  /** The segment it shows, from the root's `segments`. */
  segment: DateInputSegmentData
  /** The text between segments, which it shows unless it has children. Segments you type in take none. */
  children?: React.ReactNode
}

// Time Input's primitive has the same slots and state.
type Segmented = typeof dateInput
type EditableType = Exclude<DateInputSegmentData["type"], "literal">

// The root's segments in the page, by key, so typing moves on to the next one.
const FieldsContext = createContext(new Map<string, HostInstance>())

function useSegment(primitive: Segmented, { segment, ...props }: SegmentProps) {
  return segment.editable ? (
    <EditableSegment primitive={primitive} segment={segment} {...props} />
  ) : (
    <LiteralSegment primitive={primitive} segment={segment} {...props} />
  )
}

function LiteralSegment({
  primitive,
  segment,
  children = segment.text,
  ...props
}: SegmentProps & { primitive: Segmented }) {
  return usePart(
    primitive,
    "segment",
    { segment, id: segment.key } as { segment: DateInputSegmentData },
    { ...props, children } as PartProps<"text", DateInputSegmentState>,
    "text"
  )
}

function EditableSegment({
  primitive,
  segment,
  children: _,
  ref,
  onAccessibilityAction,
  onChangeText,
  onKeyPress,
  ...props
}: SegmentProps & { primitive: Segmented }) {
  const { api } = useHandle(primitive)
  const { adopt, blur, keydown, remove, segments, store } = api.internal
  const { key, text } = segment
  const type = segment.type as EditableType
  const fields = React.useContext(FieldsContext)
  const focus = useFieldFocus(props)
  const [, putBack] = React.useReducer((count: number) => count + 1, 0)
  const register = React.useCallback(
    (el: HostInstance | null) => {
      if (!el) {
        return
      }
      fields.set(key, el)
      return () => void fields.delete(key)
    },
    [fields, key]
  )
  // Core moves through the DOM's elements, so here it's told none and this moves.
  const move = (offset: number) => {
    const keys = segments()
      .filter(({ editable }) => editable)
      .map((other) => other.key)
    fields.get(keys[keys.indexOf(key) + offset])?.focus()
  }
  const el = undefined as unknown as HTMLInputElement
  return usePart(
    primitive,
    "segment",
    { segment, id: key } as { segment: DateInputSegmentData },
    {
      accessibilityActions: [{ name: "increment" }, { name: "decrement" }],
      autoCapitalize: "none",
      autoCorrect: false,
      inputMode: type === "dayPeriod" ? "text" : "numeric",
      placeholder: type === "year" ? "––––" : "––",
      selectTextOnFocus: true,
      spellCheck: false,
      ...props,
      ref: ref ? mergeRefs(ref, register) : register,
      value: text,
      onFocus: focus.onFocus,
      onBlur(event) {
        focus.onBlur?.(event)
        blur()
      },
      onAccessibilityAction(event) {
        onAccessibilityAction?.(event)
        const { actionName } = event.nativeEvent
        if (actionName === "increment" || actionName === "decrement") {
          const arrow = actionName === "increment" ? "ArrowUp" : "ArrowDown"
          keydown(keyEvent(arrow), type, el)
        }
      },
      onChangeText(next) {
        onChangeText?.(next)
        const event = inputEvent()
        if (next.length < text.length && text.startsWith(next)) {
          remove(type, el, true, event)
        } else {
          adopt(type, el, next, event)
          const { buffer, fields: typed } = store.get()
          if (!buffer && typed[type] !== null) {
            move(1)
          }
        }
        putBack()
      },
      onKeyPress(event) {
        onKeyPress?.(event)
        if (event.nativeEvent.key === "Backspace" && !text) {
          move(-1)
        }
      },
    },
    "input"
  )
}

function useSegmentedRoot(
  instance: ReturnType<typeof usePrimitive<Segmented>>,
  field: ReturnType<typeof useFieldControl>,
  { render, children, style, ...props }: RootProps,
  Segment: (props: SegmentProps) => React.ReactNode
) {
  const [fields] = React.useState(() => new Map<string, HostInstance>())
  const content = (state: DateInputState) => (
    <FieldsContext.Provider value={fields}>
      {children === undefined
        ? state.segments.map((segment) => (
            <Segment key={segment.key} segment={segment} />
          ))
        : typeof children === "function"
          ? children(state)
          : children}
    </FieldsContext.Provider>
  )
  return usePart(
    instance,
    "root",
    {},
    {
      ...props,
      style: (state) => [
        styles.root,
        typeof style === "function" ? style(state) : style,
      ],
      children: content,
      render: controlRender(field, "view", render),
    }
  )
}

// Dates and times read left to right in every language.
const styles = StyleSheet.create({
  root: { alignItems: "center", direction: "ltr", flexDirection: "row" },
})

export {
  type RootProps,
  type Segmented,
  type SegmentProps,
  useSegment,
  useSegmentedRoot,
}
