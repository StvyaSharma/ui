import {
  imageCropper,
  type ImageCropperFlipProps,
  type ImageCropperHandlePosition,
  type ImageCropperHandleProps,
  type ImageCropperHandleState,
  type ImageCropperOptions,
  type ImageCropperState,
} from "@ui-sdk/core/image-cropper"
import * as React from "react"
import {
  Image,
  Platform,
  StyleSheet,
  View,
  type HostInstance,
  type ViewProps,
  type ViewStyle,
} from "react-native"
import { pointerEvent, useDrag, withHandlers } from "./drag"
import { keyEvent } from "./press-event"
import { mergeRefs } from "./render-element"
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  type SliderProps,
} from "./slider"
import { inputEvent } from "./text-control"
import { stepActions, stepWith, under } from "./track"
import {
  createParts,
  useHandle,
  usePart,
  usePrimitive,
  type PartProps,
} from "./use-primitive"

const parts = createParts(imageCropper, { rotate: "button" })

// Where the image and the crop show, which core moves without telling the parts.
function useCropper() {
  const cropper = useHandle(imageCropper)
  const { layout, store } = cropper.api.internal
  const now = React.useSyncExternalStore(store.subscribe, store.get)
  return { cropper, now, at: layout() }
}

/**
 * The props of `ImageCropper`.
 * @experimental
 */
type ImageCropperProps = ImageCropperOptions &
  PartProps<"view", ImageCropperState>

/**
 * The root: a group around the image and its controls, busy until the image loads. Cut the image itself with
 * an image library, like `expo-image-manipulator`, from the crop it reports.
 * @experimental
 */
function ImageCropper({
  src,
  crop,
  defaultCrop,
  onCropChange,
  onCropCommit,
  mode,
  aspectRatio,
  shape,
  minWidth,
  minHeight,
  maxZoom,
  disabled,
  controller,
  debug,
  ...props
}: ImageCropperProps) {
  const cropper = usePrimitive(imageCropper, {
    src,
    crop,
    defaultCrop,
    onCropChange,
    onCropCommit,
    mode,
    aspectRatio,
    shape,
    minWidth,
    minHeight,
    maxZoom,
    disabled,
    controller,
    debug,
  })
  return usePart(cropper, "root", {}, props)
}

const lengthOf = (...values: unknown[]) => {
  const length = values.find((value) => value !== undefined)
  return typeof length === "number" ? length : 0
}

/**
 * The area the image shows in. Give it a size; its padding, in numbers, keeps the image off its edges. In a
 * frame, a finger pans the image and two zoom it.
 * @experimental
 */
function ImageCropperViewport({
  ref,
  style,
  onLayout,
  ...props
}: PartProps<"view", ImageCropperState>) {
  const cropper = useHandle(imageCropper)
  const { panCancel, panEnd, panMove, panStart, setBox } = cropper.api.internal
  const el = React.useRef<HostInstance>(null)
  const { mode } = cropper.state
  const isFrame = mode === "frame"
  // The fingers on it, told apart by React Native's identifiers.
  const [fingers] = React.useState(() => new Set<number>())
  const follow = (native: Parameters<typeof pointerEvent>[0]) => {
    const { touches } = native.nativeEvent
    const down = touches.map((touch) => pointerEvent(native, touch))
    const ids = new Set(down.map(({ pointerId }) => pointerId))
    for (const id of [...fingers]) {
      if (!ids.has(id)) {
        fingers.delete(id)
        const { pageX, pageY } = native.nativeEvent
        panEnd(pointerEvent(native, { pageX, pageY, identifier: id }))
      }
    }
    for (const event of down) {
      if (fingers.has(event.pointerId)) {
        panMove(event)
      } else if (el.current) {
        fingers.add(event.pointerId)
        panStart(event, el.current as unknown as HTMLElement)
      }
    }
  }
  let resolved: ViewProps["style"]
  return usePart(
    cropper,
    "viewport",
    {},
    {
      ...withHandlers(props, {
        ...(isFrame && { onStartShouldSetResponder: () => true }),
        onResponderTerminationRequest: () => false,
        onResponderGrant(native) {
          follow(native)
          return true
        },
        onResponderStart: follow,
        onResponderMove: follow,
        onResponderEnd: follow,
        onResponderTerminate(native) {
          fingers.clear()
          panCancel(pointerEvent(native))
        },
      }),
      ref: ref ? mergeRefs(ref, el) : el,
      style(state) {
        resolved = typeof style === "function" ? style(state) : style
        return [styles.viewport, resolved]
      },
      onLayout(event) {
        onLayout?.(event)
        const own = StyleSheet.flatten(resolved) as ViewStyle | undefined
        const across = own?.paddingHorizontal ?? own?.padding
        const down = own?.paddingVertical ?? own?.padding
        const left = lengthOf(own?.paddingLeft, own?.paddingStart, across)
        const right = lengthOf(own?.paddingRight, own?.paddingEnd, across)
        const top = lengthOf(own?.paddingTop, down)
        const bottom = lengthOf(own?.paddingBottom, down)
        const { width, height } = event.nativeEvent.layout
        const border = lengthOf(own?.borderWidth)
        setBox({
          left,
          top,
          width: Math.max(0, width - left - right - 2 * border),
          height: Math.max(0, height - top - bottom - 2 * border),
        })
      },
    }
  )
}

/**
 * The image, from the root's `src`, turned and flipped. Give it an `alt`.
 * @experimental
 */
function ImageCropperImage({
  style,
  onLoad,
  onError,
  ...props
}: Omit<PartProps<"image", ImageCropperState>, "source" | "src">) {
  const { cropper, now, at } = useCropper()
  const { api, instance } = cropper
  const { failed, loaded } = api.internal
  const { crop, natural, src } = now
  const place =
    at && crop && natural
      ? ({
          left: at.image.left + (at.image.width - natural.width * at.scale) / 2,
          top: at.image.top + (at.image.height - natural.height * at.scale) / 2,
          width: natural.width * at.scale,
          height: natural.height * at.scale,
          transform: [
            { scaleX: crop.flipX ? -1 : 1 },
            { scaleY: crop.flipY ? -1 : 1 },
            { rotate: `${crop.rotation}deg` },
          ],
        } as const)
      : styles.unplaced
  return usePart(
    cropper,
    "image",
    {},
    {
      ...props,
      source: src ? { uri: src } : undefined,
      resizeMode: "stretch",
      style: (state) => [
        styles.placed,
        typeof style === "function" ? style(state) : style,
        place,
      ],
      onLoad(event) {
        onLoad?.(event)
        const { source } = event.nativeEvent
        const settle = (width: number, height: number) => {
          if (instance.get().src === src) {
            loaded({ naturalWidth: width, naturalHeight: height })
          }
        }
        // iOS reports the size it decoded for this view, not the image's own.
        if (Platform.OS === "ios" && src) {
          Image.getSize(src, settle, () => settle(source.width, source.height))
        } else {
          settle(source.width, source.height)
        }
      },
      onError(event) {
        onError?.(event)
        failed()
      },
    },
    "image"
  )
}

const moves = [
  { name: "left", label: "Move left", key: "ArrowLeft" },
  { name: "right", label: "Move right", key: "ArrowRight" },
  { name: "up", label: "Move up", key: "ArrowUp" },
  { name: "down", label: "Move down", key: "ArrowDown" },
]

/**
 * The crop. A finger drags it in a box. Screen readers zoom it by swiping up and down, and move it with its
 * actions, whose labels are `accessibilityActions` with the same names.
 * @experimental
 */
function ImageCropperSelection({
  ref,
  style,
  onAccessibilityAction,
  ...props
}: PartProps<"view", ImageCropperState>) {
  const { cropper, now, at } = useCropper()
  const { keydown, selectionPointerdown } = cropper.api.internal
  const { crop } = now
  const { mode } = cropper.state
  const drag = useDrag(
    (event, el) => selectionPointerdown(event, el, "move"),
    cropper.state.disabled
  )
  return usePart(cropper, "selection", {}, {
    accessible: true,
    accessibilityActions: [
      ...stepActions,
      ...moves.map(({ name, label }) => ({ name, label })),
    ],
    "aria-valuetext":
      crop && `${crop.width} by ${crop.height} pixels, at ${crop.x}, ${crop.y}`,
    ...drag.on(props),
    // In a frame, presses reach the viewport under it.
    pointerEvents: mode === "frame" ? "none" : props.pointerEvents,
    ref: ref ? mergeRefs(ref, drag.ref) : drag.ref,
    style: (state) => [
      styles.placed,
      typeof style === "function" ? style(state) : style,
      at?.selection,
    ],
    onAccessibilityAction(event) {
      stepWith(
        (direction) => keydown(keyEvent(direction > 0 ? "+" : "-"), "move"),
        onAccessibilityAction
      )(event)
      const move = moves.find(
        ({ name }) => name === event.nativeEvent.actionName
      )
      if (move) {
        keydown(keyEvent(move.key), "move")
      }
    },
  } as PartProps<"view", ImageCropperState>)
}

/**
 * Lines across the selection in thirds. Put it in the selection, and style `lineStyle` to color them.
 * @experimental
 */
function ImageCropperGrid({
  lineStyle,
  style,
  children,
  ...props
}: PartProps<"view", ImageCropperState> & {
  /** Styles each line. */
  lineStyle?: ViewStyle
}) {
  const lines = [1, 2].map((third) => {
    const at = `${(third * 100) / 3}%` as const
    return (
      <React.Fragment key={third}>
        <View style={[styles.column, { left: at }, lineStyle]} />
        <View style={[styles.line, { top: at }, lineStyle]} />
      </React.Fragment>
    )
  })
  return usePart(
    imageCropper,
    "grid",
    {},
    {
      pointerEvents: "none",
      ...props,
      style: under(StyleSheet.absoluteFill as ViewStyle, style),
      children: children ?? lines,
    }
  )
}

// Where each handle sits on the selection, as fractions of it, and the key that grows it there.
const spots = {
  n: [0.5, 0, "ArrowUp", "ArrowDown"],
  e: [1, 0.5, "ArrowRight", "ArrowLeft"],
  s: [0.5, 1, "ArrowDown", "ArrowUp"],
  w: [0, 0.5, "ArrowLeft", "ArrowRight"],
  ne: [1, 0, "ArrowRight", "ArrowLeft"],
  nw: [0, 0, "ArrowLeft", "ArrowRight"],
  se: [1, 1, "ArrowRight", "ArrowLeft"],
  sw: [0, 1, "ArrowLeft", "ArrowRight"],
} satisfies Record<ImageCropperHandlePosition, [number, number, string, string]>

/**
 * An edge or corner of the selection, by its `position`, that resizes it in a box. Put it in the viewport,
 * after the selection. It's centered on its spot.
 * @experimental
 */
function ImageCropperHandle({
  position,
  ref,
  style,
  onAccessibilityAction,
  ...props
}: PartProps<"view", ImageCropperHandleState> & ImageCropperHandleProps) {
  const { cropper, now, at } = useCropper()
  const { keydown, selectionPointerdown } = cropper.api.internal
  const { crop } = now
  const drag = useDrag(
    (event, el) => selectionPointerdown(event, el, position),
    cropper.state.disabled
  )
  const [across, down, grow, shrink] = spots[position]
  return usePart(
    cropper,
    "handle",
    { position, id: position } as ImageCropperHandleProps,
    {
      accessible: true,
      accessibilityActions: stepActions,
      hitSlop: 12,
      "aria-valuetext": crop && `${crop.width} by ${crop.height} pixels`,
      ...drag.on(props),
      ref: ref ? mergeRefs(ref, drag.ref) : drag.ref,
      style: (state) => [
        styles.handle,
        typeof style === "function" ? style(state) : style,
        at && {
          left: at.selection.left + across * at.selection.width,
          top: at.selection.top + down * at.selection.height,
        },
      ],
      onAccessibilityAction: stepWith(
        (direction) =>
          keydown(keyEvent(direction > 0 ? grow : shrink), position),
        onAccessibilityAction
      ),
    } as PartProps<"view", ImageCropperHandleState>
  )
}

/**
 * The props of `ImageCropperZoom`.
 * @experimental
 */
type ImageCropperZoomProps = Omit<
  SliderProps<number>,
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "onValueCommit"
  | "min"
  | "max"
  | "controller"
>

/**
 * A `Slider` for the zoom, from 1 to `maxZoom`. Put Slider's parts in it, or style the ones it renders.
 * @experimental
 */
function ImageCropperZoom({
  step = 0.1,
  disabled,
  children,
  ...props
}: ImageCropperZoomProps) {
  const { cropper, now } = useCropper()
  const { zoomCommit, zoomInput } = cropper.api.internal
  const { maxZoom, status, disabled: isOff } = now
  return (
    <Slider
      {...props}
      step={step}
      min={1}
      max={maxZoom}
      value={cropper.api.getZoom()}
      disabled={disabled || isOff || status !== "loaded"}
      onValueChange={(zoom, { event }) =>
        zoomInput(event ?? inputEvent(), { valueAsNumber: zoom, value: "" })
      }
      onValueCommit={(_, { event }) => zoomCommit(event ?? inputEvent())}
    >
      {children ?? (
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb aria-label="Zoom" />
          </SliderTrack>
        </SliderControl>
      )}
    </Slider>
  )
}

/**
 * A button that turns the image a quarter clockwise.
 * @experimental
 */
const ImageCropperRotate = parts.Rotate

/**
 * A button that mirrors the image, left to right or, with `direction="vertical"`, top to bottom.
 * @experimental
 */
function ImageCropperFlip({
  direction,
  ...props
}: PartProps<"button", ImageCropperState> & ImageCropperFlipProps) {
  const part = { direction, id: direction ?? "horizontal" }
  return usePart(imageCropper, "flip", part, props, "button")
}

const styles = StyleSheet.create({
  column: { position: "absolute", top: 0, bottom: 0, width: 1 },
  handle: {
    position: "absolute",
    transform: [{ translateX: "-50%" }, { translateY: "-50%" }],
  },
  line: { position: "absolute", left: 0, right: 0, height: 1 },
  placed: { position: "absolute" },
  unplaced: { width: "100%", height: "100%", opacity: 0 },
  // The crop counts from the image's left in every language.
  viewport: { direction: "ltr", overflow: "hidden" },
})

export { createImageCropperController } from "@ui-sdk/core/image-cropper"
export type {
  ImageCrop,
  ImageCropperApi,
  ImageCropperChangeOptions,
  ImageCropperController,
  ImageCropperCropChangeDetails,
  ImageCropperCropChangeReason,
  ImageCropperCropCommitDetails,
  ImageCropperFlipDirection,
  ImageCropperFlipProps,
  ImageCropperHandlePosition,
  ImageCropperHandleProps,
  ImageCropperHandleState,
  ImageCropperMode,
  ImageCropperOptions,
  ImageCropperPrimitive,
  ImageCropperShape,
  ImageCropperState,
  ImageRotation,
} from "@ui-sdk/core/image-cropper"

export {
  ImageCropper,
  ImageCropperFlip,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  type ImageCropperProps,
  ImageCropperRotate,
  ImageCropperSelection,
  ImageCropperViewport,
  ImageCropperZoom,
  type ImageCropperZoomProps,
}
