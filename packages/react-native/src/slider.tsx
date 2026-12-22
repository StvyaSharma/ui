import {
  slider as sliderPrimitive,
  type SliderOptions,
  type SliderState,
  type SliderThumbProps,
  type SliderThumbState,
  type SliderValueState,
} from "@ui-sdk/core/slider"
import { percentOf } from "@ui-sdk/core/renderer/native"
import * as React from "react"
import { I18nManager, StyleSheet, type HostInstance } from "react-native"
import { createContext } from "./contexts"
import { useRead } from "./follow"
import { isWithin, plainBox, useDrag } from "./drag"
import { controlRender, useFieldControl, withLabel } from "./field-context"
import { useGestures, type Live } from "./gestures-context"
import { thumbPlace } from "./motions"
import { mergeRefs } from "./render-element"
import { inputEvent } from "./text-control"
import { stepActions, stepWith, under, withAfter } from "./track"
import {
  createParts,
  extendHandle,
  HandleScope,
  usePart,
  usePrimitive,
  type PartProps,
  type PrimitiveHandle,
} from "./use-primitive"

const parts = createParts(sliderPrimitive, {
  indicator: "view",
  value: "text",
})

type SliderContextValue = PrimitiveHandle<typeof sliderPrimitive> & {
  // The field a single thumb joins. A range joins it on the root instead.
  field: ReturnType<typeof useFieldControl>
  track: React.RefObject<HostInstance | null>
  thumbs: Map<number, HostInstance>
  live: Live | null
}

const SliderContext = createContext<SliderContextValue | null>(null)

function useSlider(part: string) {
  const context = React.useContext(SliderContext)
  if (!context) {
    throw new Error(`${part} must be used inside <Slider>.`)
  }
  return context
}

/**
 * The props of `Slider`.
 * @experimental
 */
type SliderProps<Value extends number | number[] = number | number[]> = Omit<
  SliderOptions<Value>,
  "form"
> &
  PartProps<"view", SliderState>

/**
 * The root: a group around the thumbs.
 * @experimental
 */
function Slider<Value extends number | number[] = number | number[]>({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min,
  max,
  step,
  largeStep,
  minStepsBetweenThumbs,
  orientation,
  thumbAlignment,
  disabled,
  readOnly,
  required,
  name,
  format,
  locale,
  controller,
  debug,
  render,
  ...props
}: SliderProps<Value>) {
  const field = useFieldControl()
  const slider = usePrimitive(sliderPrimitive, {
    value,
    defaultValue,
    onValueChange: onValueChange as SliderOptions["onValueChange"],
    onValueCommit: onValueCommit as SliderOptions["onValueCommit"],
    min,
    max,
    step,
    largeStep,
    minStepsBetweenThumbs,
    orientation,
    thumbAlignment,
    disabled: disabled || field?.disabled,
    readOnly,
    required,
    name: name ?? field?.name,
    format,
    locale,
    controller,
    debug,
  })
  // A range is a group the field's label names. A single thumb is the control itself.
  const shape = value ?? defaultValue
  const range = Array.isArray(shape) && shape.length > 1
  const track = React.useRef<HostInstance>(null)
  const [thumbs] = React.useState(() => new Map<number, HostInstance>())
  const { instance } = slider
  const live = useGestures().useLive(instance.subscribe, () => {
    const state = instance.get()
    return [state.value].flat().map((at) => percentOf(at, state))
  })
  const context = React.useMemo(
    () =>
      extendHandle(slider, {
        field: range ? null : field,
        track,
        thumbs,
        live,
      }),
    [slider, range, field, thumbs, live]
  )
  const root = {
    ...props,
    render: controlRender(range ? field : null, "view", render),
  }
  return (
    <SliderContext.Provider value={context}>
      <HandleScope handle={slider}>
        {usePart(slider, "root", {}, root)}
      </HandleScope>
    </SliderContext.Provider>
  )
}

/**
 * Where presses land. A press on the track moves the nearest thumb there, and a drag follows the finger. Make
 * it taller than the track, so it's easy to hit.
 * @experimental
 */
function SliderControl({ ref, ...props }: PartProps<"view", SliderState>) {
  const slider = useSlider("SliderControl")
  const { api, instance, track, thumbs, live } = slider
  const drag = useDrag(
    (event, control) => {
      const pressed = [...thumbs].find(([, el]) =>
        isWithin(el.getBoundingClientRect(), event, 8)
      )
      api.internal.press(
        event,
        (track.current as unknown as HTMLElement | null) ?? control,
        (pressed?.[1] ??
          thumbs.values().next().value) as unknown as HTMLElement,
        pressed?.[0] ?? null
      )
    },
    {
      disabled: useRead(instance, (state) => state.disabled),
      live,
      motion() {
        const drag = api.internal.dragging()
        if (!drag || drag.index === null) {
          return null
        }
        return {
          ...drag,
          kind: "slider",
          index: drag.index,
          track: plainBox(drag.track),
          rtl: I18nManager.isRTL,
          vertical: instance.get().orientation === "vertical",
        }
      },
    }
  )
  const control = usePart(
    slider,
    "control",
    {},
    {
      ...drag.on(props),
      ref: ref ? mergeRefs(ref, drag.ref) : drag.ref,
    }
  )
  return drag.wrap(control)
}

/**
 * The rail the thumbs move along. Positions are percentages of it.
 * @experimental
 */
function SliderTrack({ ref, ...props }: PartProps<"view", SliderState>) {
  const slider = useSlider("SliderTrack")
  const { track } = slider
  return usePart(
    slider,
    "track",
    {},
    { ...props, ref: ref ? mergeRefs(ref, track) : track }
  )
}

/**
 * The filled part of the track: up to a single thumb, or between a range's thumbs.
 * @experimental
 */
function SliderIndicator(props: PartProps<"view", SliderState>) {
  const { instance, live } = useSlider("SliderIndicator")
  const vertical = useRead(
    instance,
    (state) => state.orientation === "vertical"
  )
  const own = useGestures().useLivePart(live, { kind: "fill", vertical })
  return <parts.Indicator {...props} {...(own && { live: own })} />
}

/**
 * A thumb. Its `aria-label`, `aria-labelledby` and `accessibilityHint` go to the element screen readers hear,
 * which steps as they swipe up and down.
 * @experimental
 */
function SliderThumb({
  index = 0,
  ref,
  style,
  children,
  accessibilityLabel,
  "aria-label": label = accessibilityLabel,
  "aria-labelledby": labelledBy,
  accessibilityHint,
  ...props
}: PartProps<"view", SliderThumbState> & SliderThumbProps) {
  const slider = useSlider("SliderThumb")
  const { instance, thumbs, live } = slider
  const edge = useRead(instance, (state) => state.thumbAlignment === "edge")
  const vertical = useRead(
    instance,
    (state) => state.orientation === "vertical"
  )
  const place = { vertical, edge, rtl: I18nManager.isRTL }
  const own = useGestures().useLivePart(live, {
    kind: "thumb",
    index,
    ...place,
  })
  const register = React.useCallback(
    (el: HostInstance | null) => {
      if (!el) {
        return
      }
      thumbs.set(index, el)
      return () => void thumbs.delete(index)
    },
    [thumbs, index]
  )
  // Thumbs are told apart by their index.
  const thumb = { index, id: String(index) }
  return usePart(slider, "thumb", thumb, {
    ...props,
    ref: ref ? mergeRefs(ref, register) : register,
    ...(own && { live: own }),
    style: under(({ percent }) => thumbPlace(percent, place), style),
    children: withAfter(
      children,
      <ThumbInput
        {...thumb}
        aria-label={label}
        aria-labelledby={labelledBy}
        accessibilityHint={accessibilityHint}
      />
    ),
  })
}

// What a screen reader hears and steps, the size of the thumb.
function ThumbInput({
  index,
  id,
  ...named
}: { index: number; id: string } & Pick<
  PartProps<"view">,
  "aria-label" | "aria-labelledby" | "accessibilityHint"
>) {
  const slider = useSlider("SliderThumb")
  const { api, instance, field } = slider
  return usePart(
    slider,
    "thumb-input",
    { index, id },
    {
      ...named,
      accessible: true,
      style: StyleSheet.absoluteFill,
      accessibilityActions: stepActions,
      onAccessibilityAction: stepWith((direction) => {
        const { value, step } = instance.get()
        const now = Array.isArray(value) ? value[index] : value
        api.internal.adjust(index, now + direction * step, inputEvent())
      }),
      // A thumb's `aria-label` tells a range's thumbs apart, so a single thumb
      // still takes the field's label.
      render: controlRender(field && withLabel(field, {}), "view"),
    }
  )
}

/**
 * The formatted value, a range joined with an en dash. Children replace it.
 * @experimental
 */
function SliderValue({
  children = text,
  ...props
}: PartProps<"text", SliderValueState>) {
  return <parts.Value {...props}>{children}</parts.Value>
}

const text = (state: SliderValueState) => state.text

export { createSliderController } from "@ui-sdk/core/slider"
export type {
  NumberFormat,
  SliderApi,
  SliderChangeOptions,
  SliderController,
  SliderOptions,
  SliderPrimitive,
  SliderState,
  SliderThumbProps,
  SliderThumbState,
  SliderValueChangeDetails,
  SliderValueChangeReason,
  SliderValueCommitDetails,
  SliderValueState,
} from "@ui-sdk/core/slider"

export {
  Slider,
  SliderControl,
  SliderIndicator,
  type SliderProps,
  SliderThumb,
  SliderTrack,
  SliderValue,
}
