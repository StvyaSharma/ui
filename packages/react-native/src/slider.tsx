import {
  slider as sliderPrimitive,
  type SliderOptions,
  type SliderState,
  type SliderThumbProps,
  type SliderThumbState,
  type SliderValueState,
} from "@ui-sdk/core/slider"
import * as React from "react"
import { StyleSheet, type HostInstance } from "react-native"
import { useRead } from "./follow"
import { isWithin, useDrag } from "./drag"
import { controlRender, useFieldControl, withLabel } from "./field-context"
import { mergeRefs } from "./render-element"
import { inputEvent } from "./text-control"
import { stepActions, stepWith, thumbPlace, under, withAfter } from "./track"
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
}

const SliderContext = React.createContext<SliderContextValue | null>(null)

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
  const context = React.useMemo(
    () => extendHandle(slider, { field: range ? null : field, track, thumbs }),
    [slider, range, field, thumbs]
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
  const { api, track, thumbs } = slider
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
    useRead(slider.instance, (state) => state.disabled)
  )
  return usePart(
    slider,
    "control",
    {},
    {
      ...drag.on(props),
      ref: ref ? mergeRefs(ref, drag.ref) : drag.ref,
    }
  )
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
const SliderIndicator = parts.Indicator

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
  const { thumbs } = slider
  const isEdge = useRead(
    slider.instance,
    (state) => state.thumbAlignment === "edge"
  )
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
    style: under(
      ({ percent, orientation }) =>
        thumbPlace(percent, {
          vertical: orientation === "vertical",
          edge: isEdge,
        }),
      style
    ),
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
