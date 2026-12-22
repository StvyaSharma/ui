// What Combobox and Autocomplete share: a text field and its list. In an overlay
// the list opens beside the field. A modal takes the keyboard from the field, so
// the field renders again at the modal's top, right over itself.
import type { Primitive } from "@ui-sdk/core"
import * as React from "react"
import { Platform, ScrollView, type HostInstance } from "react-native"
import { createContext } from "./contexts"
import { controlRender, useFieldControl } from "./field-context"
import { useLayerHost } from "./layers"
import {
  Popup,
  useFlag,
  useTrigger,
  type DismissReason,
  type PlacementProps,
  type ReaderFocusProps,
} from "./popup"
import {
  createPropsStore,
  popupContent,
  type AnimationProps,
} from "./popup-parts"
import { keyEvent, pressEvent } from "./press-event"
import { mergeRefs, setRef } from "./render-element"
import { inputEvent, useFieldFocus } from "./text-control"
import { usePart, type PartProps, type PrimitiveHandle } from "./use-primitive"

type Handle = PrimitiveHandle<Primitive>
type InputProps = PartProps<"input", any>

type SearchApi = {
  internal: {
    show: (request: { reason: "trigger-press"; event: Event }) => unknown
    hide: (request: { reason: DismissReason; event: Event }) => unknown
    onInputKeyDown: (event: KeyboardEvent) => void
  }
}

const apiOf = (handle: Handle) => (handle.api as SearchApi).internal

const FieldPropsContext = createContext(createPropsStore())
// In a popup, the ref of the field that takes the typing.
const InPopupContext = createContext<React.RefObject<unknown> | null>(null)

/** Goes around a root's children, so its popup finds its field. */
function SearchScope({ children }: { children: React.ReactNode }) {
  const [store] = React.useState(createPropsStore)
  return (
    <FieldPropsContext.Provider value={store}>
      {children}
    </FieldPropsContext.Provider>
  )
}

type SearchFieldProps = {
  handle: Handle
  /** The text it shows. */
  text: string
  /** Takes what was typed. `searches` is set for a field the app put inside the popup itself. */
  onType: (text: string, event: Event, searches: boolean) => void
  props: InputProps
  /** The page's own field, which an app's `ref` holds while the popup is closed. */
  resting?: React.RefObject<HostInstance | null>
}

/** The `Input` part: the field in the page, or the live one inside the popup. */
function SearchField(field: SearchFieldProps) {
  const isInPopup = !!React.useContext(InPopupContext)
  const isOverPage = !!useLayerHost()
  if (isInPopup) {
    return <LiveField {...field} searches />
  }
  return isOverPage ? <PageField {...field} /> : <RestingField {...field} />
}

/** Tells the popup about the field in the page. */
function useShared(field: SearchFieldProps) {
  const store = React.useContext(FieldPropsContext)
  React.useLayoutEffect(() => {
    store.set(field)
  })
  React.useLayoutEffect(() => () => store.set(null), [store])
}

/** The field in the page, which keeps the keyboard while its popup shows over the page. */
function PageField(field: SearchFieldProps) {
  const { handle, text, onType, props } = field
  const { ref, render, onFocus, onChangeText, onSubmitEditing, ...rest } = props
  const own = React.useRef<HostInstance>(null)
  const focus = useFieldFocus({ ...props, onFocus })
  const trigger = useTrigger(handle)
  const refs = mergeRefs(own, trigger.ref)
  const { instance } = handle
  const [, putBack] = React.useReducer((count: number) => count + 1, 0)
  const open = React.useSyncExternalStore(
    instance.subscribe,
    () => (instance.get() as unknown as { open: boolean }).open
  )
  useShared({ ...field, resting: own })
  const isTyping = React.useRef(false)
  React.useEffect(() => {
    const el = own.current
    if (open) {
      el?.focus()
      // A list with nothing left to show closes as its field is typed in.
      return () => {
        if (!isTyping.current) {
          el?.blur()
        }
      }
    }
  }, [open])
  React.useEffect(() => {
    isTyping.current = false
  })
  return usePart(
    handle,
    "input",
    {},
    {
      autoCapitalize: "none",
      autoCorrect: false,
      submitBehavior: "submit",
      ...rest,
      ...focus,
      ref: ref ? mergeRefs(ref, refs) : refs,
      value: text,
      onFocus(event) {
        focus.onFocus?.(event)
        trigger.anchor()
        apiOf(handle).show({ reason: "trigger-press", event: pressEvent() })
      },
      onChangeText(next) {
        isTyping.current = true
        onChangeText?.(next)
        onType(next, inputEvent(), false)
        putBack()
      },
      onSubmitEditing(event) {
        onSubmitEditing?.(event)
        apiOf(handle).onInputKeyDown(keyEvent("Enter"))
      },
      render: controlRender(useFieldControl(props), "input", render),
    },
    "input"
  )
}

function RestingField({ handle, text, onType, props }: SearchFieldProps) {
  const { ref, onPress: _, render, ...rest } = props
  const own = React.useRef<HostInstance>(null)
  const focus = useFieldFocus(props)
  useShared({
    handle,
    text,
    onType,
    props: { ...props, ...focus },
    resting: own,
  })
  const trigger = useTrigger(handle)
  const refs = mergeRefs(own, trigger.ref)
  return usePart(
    handle,
    "input",
    {},
    {
      ...rest,
      ref: ref ? mergeRefs(ref, refs) : refs,
      value: text,
      caretHidden: true,
      showSoftInputOnFocus: false,
      onFocus() {
        trigger.anchor()
        own.current?.blur()
        apiOf(handle).show({ reason: "trigger-press", event: pressEvent() })
      },
      // It gives its focus away as the popup opens, which isn't the user leaving.
      onBlur: undefined,
      render: controlRender(useFieldControl(props), "input", render),
    },
    "input"
  )
}

function LiveField({
  handle,
  text,
  onType,
  props,
  resting,
  searches = false,
}: SearchFieldProps & { searches?: boolean }) {
  const { ref, onChangeText, onSubmitEditing, ...rest } = props
  const live = React.useContext(InPopupContext)! as React.RefObject<any>
  const [, putBack] = React.useReducer((count: number) => count + 1, 0)
  // The app's ref moves to this field and back, since React would only clear it.
  React.useLayoutEffect(() => {
    if (!resting || !ref) {
      return
    }
    const cleanup = setRef(ref, live.current)
    return () => {
      if (typeof cleanup === "function") {
        cleanup()
      }
      setRef(ref, resting.current)
    }
  }, [ref, resting, live])
  return usePart(
    handle,
    "input",
    // Two fields of one part, so each needs its own key.
    { id: "live" } as {},
    {
      autoCapitalize: "none",
      autoCorrect: false,
      // Android ignores it in a window that hasn't opened, so the popup focuses it.
      autoFocus: Platform.OS !== "android",
      submitBehavior: "submit",
      ...rest,
      ref: ref && !resting ? mergeRefs(ref, live) : live,
      value: text,
      onChangeText(next) {
        onChangeText?.(next)
        onType(next, inputEvent(), searches)
        putBack()
      },
      onSubmitEditing(event) {
        onSubmitEditing?.(event)
        apiOf(handle).onInputKeyDown(keyEvent("Enter"))
      },
    },
    "input"
  )
}

/** The `Content` part: the popup, with the field over the page's own at its top. */
function SearchContent({
  handle,
  props,
  children,
}: {
  handle: Handle
  props: PartProps<"view", any> &
    PlacementProps &
    ReaderFocusProps &
    AnimationProps
  /** The body, from the part's state. */
  children: (state: any) => React.ReactNode
}) {
  const {
    side,
    align = "start",
    sideOffset,
    alignOffset,
    collisionPadding,
    arrowPadding,
    anchor,
    initialFocus,
    finalFocus,
    animation,
    ...rest
  } = props
  useFlag(handle, "settled")
  const store = React.useContext(FieldPropsContext)
  const field = React.useSyncExternalStore(
    store.subscribe,
    store.get
  ) as SearchFieldProps | null
  const content = React.useRef(null)
  const live = React.useRef(null)
  // Over the page, its own field takes the typing.
  const isTypedInPage = !!useLayerHost() && !!field
  const element = usePart(
    handle,
    "content",
    {},
    popupContent(
      {
        ...rest,
        children: (state: unknown) => (
          <InPopupContext.Provider value={live}>
            {field && !isTypedInPage && <LiveField {...field} />}
            {children(state)}
          </InPopupContext.Provider>
        ),
      },
      content
    )
  )
  return (
    <Popup
      focuses={!isTypedInPage}
      handle={handle}
      element={element}
      content={content}
      onDismiss={(reason, event) => apiOf(handle).hide({ reason, event })}
      animation={animation}
      matchWidth
      initialFocus={initialFocus ?? live}
      finalFocus={finalFocus}
      placement={{
        side,
        align,
        sideOffset,
        alignOffset,
        collisionPadding,
        arrowPadding,
        anchor,
        covers: !isTypedInPage && !!field && sideOffset === undefined,
      }}
    />
  )
}

/** Data items that can outgrow the screen, and take a press while the keyboard is up. */
function DataList({ children }: { children: React.ReactNode }) {
  return <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
}

/** What the `List` parts scroll with. */
const listProps = {
  keyboardShouldPersistTaps: "handled",
} as const

export { DataList, listProps, SearchContent, SearchField, SearchScope }
