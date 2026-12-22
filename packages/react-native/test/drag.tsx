import {
  act,
  fireEvent,
  render as renderPlain,
  type screen,
} from "@testing-library/react-native"
import { Component, type ReactElement } from "react"
import { GestureRoot } from "../src/gestures"

type Element = ReturnType<typeof screen.getByTestId>
type Box = { x: number; y: number; width: number; height: number }
type Point = [x: number, y: number]

const { hasGestures } = globalThis as { hasGestures?: boolean }

/** Renders inside a `GestureRoot` in the runs that have one. */
const render = (element: ReactElement) =>
  hasGestures
    ? renderPlain(element, { wrapper: GestureRoot })
    : renderPlain(element)

class Rect {}

let placed: Record<string, Box> = {}

const touch = ([x, y]: Point, identifier: number) => ({
  pageX: x,
  pageY: y,
  identifier,
  timestamp: 0,
})

function touchEvent(points: Point[]) {
  const touches = points.map(touch)
  const [first = touch([0, 0], 0)] = touches
  return {
    nativeEvent: { ...first, touches, changedTouches: touches },
  }
}

/** The gesture of the detector around an element. */
function gestureOf(el: Element) {
  let at: Element | null = el
  while (at && !at.props.gesture) {
    at = at.parent as Element | null
  }
  return at!.props.gesture
}

/** Fingers on an element: call it with where each is now, and with none once they lift. */
function fingersOn(el: Element) {
  let before: Point[] = []
  const gesture = hasGestures ? gestureOf(el) : null
  const { x: left, y: top } = placed[el.props.testID] ?? { x: 0, y: 0 }
  const touchOf = ([x, y]: Point, id: number) => ({
    id,
    x: x - left,
    y: y - top,
    absoluteX: x,
    absoluteY: y,
  })
  /** What the UI thread does at once, before JavaScript hears of it. */
  const move = (now: Point[]) => {
    const last = before
    before = now
    if (gesture.enabled === false) {
      return
    }
    if (now.length < last.length) {
      gesture.onTouchesUp({
        allTouches: last.map(touchOf),
        changedTouches: last.map(touchOf).slice(now.length),
      })
    } else {
      const on = now.length > last.length ? "onTouchesDown" : "onTouchesMove"
      gesture[on]({
        allTouches: now.map(touchOf),
        changedTouches: now.map(touchOf).slice(last.length),
      })
    }
  }
  const go = async (...now: Point[]) => {
    if (gesture) {
      await act(async () => move(now))
      return
    }
    const isFirst = !before.length
    const isMove = before.length === now.length
    const isLift = now.length < before.length
    before = now
    await fireEvent(
      el,
      isFirst
        ? "responderGrant"
        : isMove
          ? "responderMove"
          : isLift
            ? "responderEnd"
            : "responderStart",
      touchEvent(now)
    )
  }
  return Object.assign(go, { move, gesture })
}

/** Presses at the first point, moves through the rest and lifts. */
async function drag(el: Element, ...points: Point[]) {
  if (hasGestures) {
    const fingers = fingersOn(el)
    for (const point of points) {
      await fingers(point)
    }
    await fingers()
    // State settles over the next frames.
    await act(() => new Promise((resolve) => setTimeout(resolve, 80)))
    return
  }
  const events = points.map((point) => touchEvent([point]))
  await fireEvent(el, "responderGrant", events[0])
  for (const event of events.slice(1)) {
    await fireEvent(el, "responderMove", event)
  }
  await fireEvent(el, "responderRelease", events.at(-1))
}

/** Gives elements a place, by test ID, since a test lays nothing out. */
function placeElements(boxes: Record<string, Box>) {
  placed = boxes
  Object.assign(Component.prototype, {
    clientLeft: 0,
    clientTop: 0,
    getBoundingClientRect(this: Component<{ testID?: string }>) {
      const box = boxes[this.props.testID ?? ""]
      const { x, y, width, height } = box ?? { x: 0, y: 0, width: 0, height: 0 }
      return Object.assign(new Rect(), {
        ...{ x, y, width, height, left: x, top: y },
        right: x + width,
        bottom: y + height,
      })
    },
  })
}

export { drag, fingersOn, placeElements, render }
