import {
  convertColor,
  formatColor,
  parseColor,
  toGamut,
  type Color,
} from "@ui-sdk/core/color"
import {
  colorPicker,
  type ColorPickerAreaProps,
  type ColorPickerChannelInputProps,
  type ColorPickerOptions,
  type ColorPickerSliderProps,
  type ColorPickerSliderState,
  type ColorPickerSpace,
  type ColorPickerState,
  type ColorPickerSwatchItemProps,
  type ColorPickerSwatchItemState,
} from "@ui-sdk/core/color-picker"
import {
  areaGradient,
  channelGradient,
  channelOf,
  defaultAxes,
  readChannel,
  type StepRange,
  withChannel,
} from "@ui-sdk/core/renderer/native"
import * as React from "react"
import { I18nManager, StyleSheet, View, type ViewProps } from "react-native"
import { createContext } from "./contexts"
import { useDrag } from "./drag"
import { controlRender, useFieldControl } from "./field-context"
import { useGestures, type Live } from "./gestures-context"
import { thumbPlace } from "./motions"
import { keyEvent } from "./press-event"
import { mergeRefs } from "./render-element"
import { inputEvent, type Native, useFieldFocus } from "./text-control"
import { stepActions, stepWith, under } from "./track"
import {
  createParts,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(colorPicker, { swatches: "view" })

const usePicker = () => useHandle(colorPicker)

// React Native reads no OKLCH, so colors are drawn in hex.
const hexOf = (color: Color) => formatColor(toGamut(color, "srgb"), "hex")

type WithLive = { live?: Live | null }

const AreaContext = createContext<ColorPickerAreaProps & WithLive>({})
const SliderContext = createContext<
  ColorPickerSliderProps & WithLive & { id: string }
>({ id: "" })

type ChannelSpec = ReturnType<typeof channelOf>

const gridOf = ({ max, step }: ChannelSpec) =>
  ({ min: 0, max, step }) satisfies StepRange

/**
 * The props of `ColorPicker`.
 * @experimental
 */
type ColorPickerProps = Omit<ColorPickerOptions, "form"> &
  PartProps<"view", ColorPickerState>

/**
 * The root: a group around the picker's parts.
 * @experimental
 */
function ColorPicker({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  space,
  format,
  gamut,
  disabled,
  readOnly,
  required,
  name,
  controller,
  debug,
  render,
  ...props
}: ColorPickerProps) {
  const field = useFieldControl()
  const picker = usePrimitive(colorPicker, {
    value,
    defaultValue,
    onValueChange,
    onValueCommit,
    space,
    format,
    gamut,
    disabled: disabled || field?.disabled,
    readOnly,
    required,
    name: name ?? field?.name,
    controller,
    debug,
  })
  return usePart(
    picker,
    "root",
    {},
    { ...props, render: controlRender(field, "view", render) }
  )
}

/**
 * A surface for two channels, `x` and `y`. It draws saturation by brightness or lightness itself. Others show
 * their colors with a `ColorPickerAreaCanvas` inside.
 * @experimental
 */
function ColorPickerArea({
  x,
  y,
  ref,
  style,
  ...props
}: PartProps<"view", ColorPickerState> & ColorPickerAreaProps) {
  const picker = usePicker()
  const { store } = picker.api.internal
  const specs = () => {
    const { color, space } = store.get()
    const own = defaultAxes[space]
    return {
      color,
      across: channelOf(space, x ?? own.x),
      up: channelOf(space, y ?? own.y),
    }
  }
  const live = useGestures().useLive(store.subscribe, () => {
    const { color, across, up } = specs()
    return [
      readChannel(color, across) / across.max,
      1 - readChannel(color, up) / up.max,
    ]
  })
  const drag = useDrag(
    (event, el) => picker.api.internal.areaPointerdown(event, el, x, y),
    {
      disabled: picker.state.disabled,
      live,
      motion() {
        const { across, up } = specs()
        return {
          kind: "area",
          track: drag.box(),
          rtl: I18nManager.isRTL,
          x: gridOf(across),
          y: gridOf(up),
        }
      },
    }
  )
  const axes = React.useMemo(() => ({ x, y }), [x, y])
  const context = React.useMemo(() => ({ ...axes, live }), [axes, live])
  const area = usePart(picker, "area", axes, {
    ...drag.on(props),
    ref: ref ? mergeRefs(ref, drag.ref) : drag.ref,
    style: under(({ color, space }: ColorPickerState) => {
      const own = defaultAxes[space]
      return {
        backgroundImage: areaGradient(
          color,
          x ?? own.x,
          y ?? own.y,
          I18nManager.isRTL
        ),
      }
    }, style),
  })
  return (
    <AreaContext.Provider value={context}>
      {drag.wrap(area)}
    </AreaContext.Provider>
  )
}

/**
 * The area's thumb: a slider screen readers hear as both channels. A swipe up or down steps the channel up
 * the area, and its actions step the one across.
 * @experimental
 */
function ColorPickerAreaThumb({
  style,
  onAccessibilityAction,
  ...props
}: PartProps<"view", ColorPickerState>) {
  const picker = usePicker()
  const { api } = picker
  const { x, y, live } = React.useContext(AreaContext)
  const own = useGestures().useLivePart(live ?? null, { kind: "point" })
  const { space } = picker.state
  const across = channelOf(space, x ?? defaultAxes[space].x).label
  const press = (key: string) => {
    api.internal.areaKeydown(keyEvent(key), x, y)
    api.internal.commitKeys()
  }
  const [more, less] = I18nManager.isRTL
    ? ["ArrowLeft", "ArrowRight"]
    : ["ArrowRight", "ArrowLeft"]
  return usePart(
    picker,
    "area-thumb",
    { x, y },
    {
      accessible: true,
      accessibilityActions: [
        ...stepActions,
        { name: "more", label: `${across} +` },
        { name: "less", label: `${across} −` },
      ],
      ...props,
      ...(own && { live: own }),
      style: under(styles.areaThumb, style),
      onAccessibilityAction(event) {
        stepWith(
          (direction) => press(direction > 0 ? "ArrowUp" : "ArrowDown"),
          onAccessibilityAction
        )(event)
        const { actionName } = event.nativeEvent
        if (actionName === "more" || actionName === "less") {
          press(actionName === "more" ? more : less)
        }
      },
    }
  )
}

const rows = 24
const stops = 16

/**
 * Draws the area for channels no two gradients do, like OKLCH's chroma by lightness, in rows of color. Colors
 * outside the gamut stay transparent.
 * @experimental
 */
function ColorPickerAreaCanvas({ style, ...props }: ViewProps) {
  const { color, space } = usePicker().state
  const own = React.useContext(AreaContext)
  const x = channelOf(space, own.x ?? defaultAxes[space].x)
  const y = channelOf(space, own.y ?? defaultAxes[space].y)
  // Only the channels the area doesn't show change its picture.
  const base = withChannel(withChannel({ ...color, alpha: 1 }, x, 0), y, 0)
  const key = `${base.space} ${base.coords.join(" ")} ${x.name} ${y.name}`
  const gradients = React.useMemo(
    () =>
      Array.from({ length: rows }, (_, row) => {
        const atRow = withChannel(base, y, (1 - (row + 0.5) / rows) * y.max)
        const colors = Array.from({ length: stops + 1 }, (_, stop) => {
          const at = withChannel(atRow, x, (stop / stops) * x.max)
          const { coords } = convertColor(at, "srgb")
          const fits = coords.every(
            (coord) => (coord ?? 0) > -0.001 && (coord ?? 0) < 1.001
          )
          return `${hexOf(at)}${fits ? "" : "00"}`
        })
        const across = I18nManager.isRTL ? "to left" : "to right"
        return `linear-gradient(${across}, ${colors.join(", ")})`
      }),
    [key]
  )
  return (
    <View
      aria-hidden
      pointerEvents="none"
      {...props}
      style={[StyleSheet.absoluteFill, style]}
    >
      {gradients.map((backgroundImage, row) => (
        <View key={row} style={[styles.row, { backgroundImage }]} />
      ))}
    </View>
  )
}

// A hue track shows each hue at full strength, so it doesn't fade as the color goes gray or dark.
const vivid: Record<ColorPickerSpace, Color["coords"]> = {
  hsv: [0, 100, 100],
  hsl: [0, 100, 50],
  srgb: [0, 0, 0],
  oklch: [0.7, 0.12, 0],
}

/**
 * A track for one `channel`, drawn with the colors along it. Its `backgroundImage` can be replaced.
 * @experimental
 */
function ColorPickerSlider({
  channel,
  orientation,
  ref,
  style,
  ...props
}: PartProps<"view", ColorPickerSliderState> & ColorPickerSliderProps) {
  const picker = usePicker()
  // Its own key, so a picker can hold several.
  const id = React.useId()
  const { sliderPointerdown, sliderValue, store } = picker.api.internal
  const live = useGestures().useLive(store.subscribe, () => [
    (sliderValue(channel) / channelOf(store.get().space, channel).max) * 100,
  ])
  const drag = useDrag(
    (event, el) => sliderPointerdown(event, el, channel, orientation),
    {
      disabled: picker.state.disabled,
      live,
      motion: () => ({
        kind: "channel",
        track: drag.box(),
        rtl: I18nManager.isRTL,
        vertical: orientation === "vertical",
      }),
    }
  )
  const part = React.useMemo(
    () => ({ id, channel, orientation }),
    [id, channel, orientation]
  )
  const context = React.useMemo(() => ({ ...part, live }), [part, live])
  const slider = usePart(picker, "slider", part, {
    ...drag.on(props),
    ref: ref ? mergeRefs(ref, drag.ref) : drag.ref,
    style: under((state: ColorPickerSliderState) => {
      const spec = channelOf(state.space, state.channel)
      const color =
        spec.name === "hue"
          ? { space: state.space, coords: vivid[state.space], alpha: 1 }
          : state.color
      const across = I18nManager.isRTL ? "to left" : "to right"
      return {
        backgroundImage: channelGradient(
          color,
          spec,
          state.orientation === "vertical" ? "to top" : across,
          hexOf
        ),
      }
    }, style),
  })
  return (
    <SliderContext.Provider value={context}>
      {drag.wrap(slider)}
    </SliderContext.Provider>
  )
}

/**
 * The slider's thumb, centered on its value. Screen readers step it by swiping up and down.
 * @experimental
 */
function ColorPickerSliderThumb({
  style,
  onAccessibilityAction,
  ...props
}: PartProps<"view", ColorPickerSliderState>) {
  const { api } = usePicker()
  const { live, ...slider } = React.useContext(SliderContext)
  const place = {
    vertical: slider.orientation === "vertical",
    edge: false,
    rtl: I18nManager.isRTL,
  }
  const own = useGestures().useLivePart(live ?? null, {
    kind: "thumb",
    index: 0,
    ...place,
  })
  return usePart(colorPicker, "slider-thumb", slider, {
    accessible: true,
    accessibilityActions: stepActions,
    ...props,
    ...(own && { live: own }),
    style: under((state: ColorPickerSliderState) => {
      const { max } = channelOf(state.space, state.channel)
      return thumbPlace((state.channelValue / max) * 100, place)
    }, style),
    onAccessibilityAction: stepWith((direction) => {
      const key = direction > 0 ? "ArrowUp" : "ArrowDown"
      api.internal.sliderKeydown(keyEvent(key), slider.channel)
      api.internal.commitKeys()
    }, onAccessibilityAction),
  })
}

/**
 * A text field that reads any CSS color once it's submitted or loses focus. Text that isn't one goes back to
 * the value.
 * @experimental
 */
function ColorPickerInput({
  onChangeText,
  onSubmitEditing,
  ...props
}: Native<ColorPickerState>) {
  const picker = usePicker()
  const { commitText, setText, store } = picker.api.internal
  const focus = useFieldFocus(props)
  // Its own key, so each input of a picker follows the value.
  const id = React.useId()
  const text = React.useSyncExternalStore(
    store.subscribe,
    () => store.get().text ?? store.get().value
  )
  return usePart(
    picker,
    "input",
    { id },
    {
      autoCapitalize: "none",
      autoCorrect: false,
      spellCheck: false,
      ...props,
      value: text,
      onFocus: focus.onFocus,
      onBlur(event) {
        focus.onBlur?.(event)
        commitText(inputEvent())
      },
      onChangeText(next) {
        onChangeText?.(next)
        setText(next)
      },
      onSubmitEditing(event) {
        onSubmitEditing?.(event)
        commitText(inputEvent())
      },
    },
    "input"
  )
}

/**
 * A number field for one `channel`, in the units people read it in, which it sets once it's submitted or
 * loses focus.
 * @experimental
 */
function ColorPickerChannelInput({
  channel,
  onChangeText,
  onSubmitEditing,
  ...props
}: Native<ColorPickerState> & ColorPickerChannelInputProps) {
  const picker = usePicker()
  const { setChannelValue, sliderValue, store } = picker.api.internal
  const focus = useFieldFocus(props)
  const id = React.useId()
  const [draft, setDraft] = React.useState<string | null>(null)
  const { step } = channelOf(picker.state.space, channel)
  const value = React.useSyncExternalStore(store.subscribe, () =>
    sliderValue(channel)
  )
  const digits = Math.max(0, -Math.floor(Math.log10(step)))
  const commit = () => {
    if (draft !== null) {
      setChannelValue(
        channel,
        parseFloat(draft.replace(",", ".")),
        inputEvent()
      )
    }
    setDraft(null)
  }
  return usePart(
    picker,
    "channel-input",
    { id, channel },
    {
      inputMode: "decimal",
      ...props,
      value: draft ?? String(Number(value.toFixed(digits))),
      onFocus: focus.onFocus,
      onBlur(event) {
        focus.onBlur?.(event)
        commit()
      },
      onChangeText(next) {
        onChangeText?.(next)
        setDraft(next)
      },
      onSubmitEditing(event) {
        onSubmitEditing?.(event)
        commit()
      },
    },
    "input"
  )
}

/**
 * The color itself, as its background, named for screen readers.
 * @experimental
 */
function ColorPickerSwatch({
  style,
  ...props
}: PartProps<"view", ColorPickerState>) {
  return usePart(
    colorPicker,
    "swatch",
    {},
    {
      accessible: true,
      ...props,
      style: under(
        ({ color }: ColorPickerState) => ({ backgroundColor: hexOf(color) }),
        style
      ),
    }
  )
}

/**
 * A list of preset colors.
 * @experimental
 */
const ColorPickerSwatches = parts.Swatches

/**
 * A preset color, as its background. Pressing it sets the value.
 * @experimental
 */
function ColorPickerSwatchItem({
  value,
  style,
  ...props
}: PartProps<"button", ColorPickerSwatchItemState> &
  ColorPickerSwatchItemProps) {
  const color = parseColor(value)
  return usePart(
    colorPicker,
    "swatch-item",
    { value, id: value } as ColorPickerSwatchItemProps,
    {
      ...props,
      style: under(
        { backgroundColor: color ? hexOf(color) : undefined },
        style
      ),
    },
    "button"
  )
}

const styles = StyleSheet.create({
  areaThumb: {
    transform: [
      { translateX: I18nManager.isRTL ? "50%" : "-50%" },
      { translateY: "-50%" },
    ],
  },
  row: { flex: 1 },
})

export { createColorPickerController } from "@ui-sdk/core/color-picker"
export type {
  Color,
  ColorChannel,
  ColorFormat,
  ColorGamut,
  ColorPickerApi,
  ColorPickerAreaProps,
  ColorPickerChangeOptions,
  ColorPickerChannelInputProps,
  ColorPickerController,
  ColorPickerOptions,
  ColorPickerPrimitive,
  ColorPickerSliderProps,
  ColorPickerSliderState,
  ColorPickerSpace,
  ColorPickerState,
  ColorPickerSwatchItemProps,
  ColorPickerSwatchItemState,
  ColorPickerValueChangeDetails,
  ColorPickerValueChangeReason,
  ColorPickerValueCommitDetails,
} from "@ui-sdk/core/color-picker"

export {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaCanvas,
  ColorPickerAreaThumb,
  ColorPickerChannelInput,
  ColorPickerInput,
  type ColorPickerProps,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerSwatches,
  ColorPickerSwatchItem,
}
