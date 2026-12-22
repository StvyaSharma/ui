// What a drag moves, as data and pure functions, so the UI thread can draw it
// without waiting for JavaScript. The rules are core's own, which are worklets.
import {
  type BoxRect,
  clamp,
  type Crop,
  fractionAlong,
  layoutOf,
  type Limits,
  moveThumb,
  type Pan,
  panCrop,
  type PanelConstraints,
  percentOf,
  resizeAt,
  resizeCrop,
  type ResizeHandle,
  type Size,
  type SliderRange,
  snapToStep,
  type StepRange,
} from "@ui-sdk/core/renderer/native"
import type { ViewStyle } from "react-native"

type Point = { x: number; y: number }

type CropView = {
  natural: Size
  limits: Limits
  box: BoxRect
  mode: "box" | "frame"
}

/** A drag under way, with everything that decides where it goes. */
type Motion =
  | {
      kind: "slider"
      values: readonly number[]
      index: number
      /** How far the press was from the thumb's value. */
      offset: number
      range: SliderRange
      track: BoxRect
      rtl: boolean
      vertical: boolean
    }
  | { kind: "area"; track: BoxRect; rtl: boolean; x: StepRange; y: StepRange }
  | { kind: "channel"; track: BoxRect; rtl: boolean; vertical: boolean }
  | {
      kind: "panels"
      base: readonly number[]
      constraints: readonly PanelConstraints[]
      handle: number
      locked: readonly boolean[]
      from: number
      /** The pixels panels share, negative where the start is on the right. */
      space: number
      vertical: boolean
    }
  | ({
      kind: "crop"
      crop: Crop
      handle: ResizeHandle
      from: Point
      scale: number
    } & CropView)
  | ({ kind: "frame"; pan: Pan } & CropView)

// How far state may be from what's drawn, in the units each shows. Past it, the
// app changed or refused the value. A crop rounds to whole pixels of its image.
const nearness = {
  slider: 1,
  area: 0.01,
  channel: 1,
  panels: 0.5,
  crop: 2,
  frame: 2,
} satisfies Record<Motion["kind"], number>

const isNear = (motion: Motion, a: readonly number[], b: readonly number[]) =>
  a.length === b.length &&
  a.every((value, at) => Math.abs(value - b[at]) <= nearness[motion.kind])

/** Where the image and the selection show, in one list. */
function cropPlaces(crop: Crop, { natural, box, mode, limits }: CropView) {
  "worklet"
  const { image, selection } = layoutOf(crop, natural, box, mode, limits.aspect)
  return [image, selection].flatMap(({ left, top, width, height }) => [
    left,
    top,
    width,
    height,
  ])
}

/** What a motion shows with its fingers at `points`: percentages, fractions, or places on screen. */
function follow(motion: Motion, points: readonly Point[]) {
  "worklet"
  const [point] = points
  switch (motion.kind) {
    case "slider": {
      const { index, offset, range, track, rtl, vertical } = motion
      const at = fractionAlong(point, track, { rtl, vertical })
      const target = range.min + at * (range.max - range.min) - offset
      return moveThumb(motion.values, index, target, range).map((value) =>
        percentOf(value, range)
      )
    }
    case "area": {
      const { track, rtl, x, y } = motion
      const along = (axis: StepRange, vertical: boolean) => {
        const at = clamp(fractionAlong(point, track, { rtl, vertical }), 0, 1)
        return snapToStep(at * axis.max, axis) / axis.max
      }
      return [along(x, false), 1 - along(y, true)]
    }
    case "channel": {
      const { track, rtl, vertical } = motion
      return [clamp(fractionAlong(point, track, { rtl, vertical }), 0, 1) * 100]
    }
    case "panels": {
      const { base, constraints, handle, locked, from, space, vertical } =
        motion
      const by = (((vertical ? point.y : point.x) - from) / space) * 100
      return resizeAt(base, constraints, handle, by, 0.5, locked).slice()
    }
    case "crop": {
      const { crop, natural, handle, from, scale, limits } = motion
      const dx = (point.x - from.x) / scale
      const dy = (point.y - from.y) / scale
      return cropPlaces(
        resizeCrop(crop, natural, handle, dx, dy, limits),
        motion
      )
    }
    case "frame":
      return cropPlaces(
        panCrop(motion.pan, points, motion.natural, motion.limits),
        motion
      )
  }
}

/** Which part of what's shown an element draws. */
type Place =
  | {
      kind: "thumb"
      index: number
      vertical: boolean
      edge: boolean
      rtl: boolean
    }
  | { kind: "fill"; vertical: boolean }
  | { kind: "point" }
  | { kind: "panel"; index: number }
  | { kind: "image"; turned: boolean }
  | { kind: "selection" }
  | { kind: "handle"; across: number; down: number }

/** Centers a thumb on its value, or keeps it inside the track's ends with `edge`. */
function thumbPlace(
  percent: number,
  { vertical = false, edge = false, rtl = false } = {}
) {
  "worklet"
  const at = `${percent || 0}%` as const
  const back = edge ? percent || 0 : 50
  // A transform doesn't turn around in right to left, as `start` does.
  const x = rtl ? back : -back
  const style: ViewStyle = vertical
    ? {
        position: "absolute",
        bottom: at,
        start: "50%",
        transform: [
          { translateX: rtl ? "50%" : "-50%" },
          { translateY: `${back}%` },
        ],
      }
    : {
        position: "absolute",
        start: at,
        top: "50%",
        transform: [{ translateX: `${x}%` }, { translateY: "-50%" }],
      }
  return style
}

/** The style that puts an element where `shown` says. */
function placeStyle(place: Place, shown: readonly number[]) {
  "worklet"
  if (!shown.length) {
    return {}
  }
  const [left, top, width, height] =
    place.kind === "image" ? shown : shown.slice(4)
  switch (place.kind) {
    case "thumb":
      return thumbPlace(shown[place.index], place)
    case "fill": {
      const start = shown.length > 1 ? shown[0] : 0
      const size = `${shown[shown.length - 1] - start}%` as const
      return place.vertical
        ? ({ bottom: `${start}%`, height: size } satisfies ViewStyle)
        : ({ start: `${start}%`, width: size } satisfies ViewStyle)
    }
    case "point":
      return {
        start: `${shown[0] * 100}%`,
        top: `${shown[1] * 100}%`,
      } satisfies ViewStyle
    case "panel":
      return place.index in shown ? { flexGrow: shown[place.index] } : {}
    case "image": {
      // Drawn at its own size and turned about its middle, which a quarter turn swaps.
      const across = place.turned ? height : width
      const down = place.turned ? width : height
      return {
        left: left + (width - across) / 2,
        top: top + (height - down) / 2,
        width: across,
        height: down,
      }
    }
    case "selection":
      return { left, top, width, height }
    case "handle":
      return {
        left: left + place.across * width,
        top: top + place.down * height,
      }
  }
}

export {
  type CropView,
  cropPlaces,
  follow,
  isNear,
  type Motion,
  type Place,
  placeStyle,
  type Point,
  thumbPlace,
}
